import { useState } from 'react';
import JSZip from 'jszip';
import { effectiveDelta, resultKey, type StepCtx } from './project';
import { APP_VERSION, DESTINATIONS, PROFILE_VERSION, destinationById } from '../core/destinations';
import { buildReport, type ReportClip } from '../core/report';
import { INDICATOR_LABEL } from '../core/types';
import { fmtDelta, fmtDur, fmtInstant } from '../core/time';
import { NewTab, Notice, Pill, StatusPill, copyText, downloadBlob, inClaudeArtifact } from './common';
import { FEEDBACK_REASONS, isTimed, originLabel, reasonLabel, type Clip, type Feedback as FeedbackT } from './model';
import { APP_URL, SUPPORT_URL } from '../config';
import { feedbackSendable, sendFeedback, track } from '../analytics';
import { COMPAT_LABEL, COMPAT_TONE, compatOf } from '../core/compat';
import { fmtDec, t, tx } from '../i18n';

export function StepResult(props: StepCtx & { generate: (ids: string[]) => void; cancel: () => void; processing: { done: number; total: number } | null }) {
  const { p, update, updateClip, statuses, coverages } = props;
  const act = p.activity!;
  const dest = destinationById(p.destination!);
  const timed = p.clips.filter(isTimed).sort((a, b) => a.confirmed!.startMs - b.confirmed!.startMs);
  const eligible = timed.filter((c) => { const s = statuses.get(c.id); return s === 'pronto' || s === 'gerado'; });
  const excluded = p.clips.filter((c) => !eligible.includes(c));
  const fresh = (c: Clip) => !!c.result && c.resultKey === resultKey(p, c);
  const generated = eligible.filter((c) => fresh(c) && c.result!.ok);
  const pendingGen = eligible.filter((c) => !fresh(c));
  const [copied, setCopied] = useState<string | null>(null);
  const [dlMsg, setDlMsg] = useState<string | null>(null);
  /** clipes cujo arquivo já foi baixado nesta versão: a pergunta "Funcionou?" aparece aberta (RF-14) */
  const [downloaded, setDownloaded] = useState<Record<string, string>>({});
  const save = async (b: Blob, n: string, kind: 'fit' | 'gpx' | 'zip' | 'report', clips: Clip[] = []) => {
    setDlMsg(await downloadBlob(b, n));
    track('download', { dest: p.destination, kind });
    if (clips.length) setDownloaded((d) => ({ ...d, ...Object.fromEntries(clips.map((c) => [c.id, c.resultKey ?? ''])) }));
  };
  /** retorno que vale para o arquivo atual; um retorno de outra versão fica como histórico (RF-06) */
  const currentFeedback = (c: Clip) => (c.feedback && c.feedback.key === resultKey(p, c) ? c.feedback : undefined);

  const reportClips = (): ReportClip[] => p.clips.map((c) => ({
    name: c.name, files: c.files.map((f) => f.name), startMs: c.confirmed?.startMs ?? 0, durationS: c.durationS ?? 0,
    timeSource: c.confirmed ? `${originLabel(c.confirmed)} (${tx(c.confirmed.source)})` : '—', rawTime: c.confirmed?.raw ? tx(c.confirmed.raw) : undefined, timeZone: c.confirmed?.timeZone ?? p.timeZone,
    deltaS: effectiveDelta(p, c), deltaSource: c.deltaOverride !== null ? 'exceção do clipe' : 'global',
    result: fresh(c) ? c.result : undefined,
    excludedReason: eligible.includes(c) ? undefined : excludeReason(c),
  }));

  function excludeReason(c: Clip): string {
    const s = statuses.get(c.id);
    if (s === 'aguardando-horario' || s === 'lendo') return t('Aguardando horário de início.');
    if (s === 'precisa-revisao') return t('Horário precisa de revisão.');
    if (s === 'aguardando-duracao') return t('Aguardando duração.');
    if (s === 'editando') return t('Edição de horário pendente.');
    if (s === 'sem-correspondencia') return coverages.get(c.id)?.noneReason === 'nodata' ? t('Sem medições no trecho do clipe.') : t('Fora do período registrado da atividade.');
    if (s === 'cobertura-parcial') return t('Cobertura parcial sem autorização para gerar com os dados disponíveis.');
    if (s === 'filmagem-a-confirmar') return t('Sinais de vídeo editado ou com velocidade alterada: confirme que é o arquivo original.');
    return t('Não elegível.');
  }

  const reportText = () => buildReport(act, p.destination!, reportClips(), p.timeZone);

  const manifest = () => ({
    app: 'PaceTake', appVersion: APP_VERSION, profile: PROFILE_VERSION, destination: p.destination,
    source: { file: act.fileName, sha256: act.sha256 },
    clips: reportClips().map((c) => ({
      clip: c.name, files: c.files, start: new Date(c.startMs).toISOString(), timeZone: c.timeZone, durationS: c.durationS, deltaS: c.deltaS, deltaSource: c.deltaSource,
      output: c.result?.ok ? c.result.fileName : null, outputGpx: c.result?.ok ? c.result.gpx?.fileName ?? null : null, coverage: c.result?.coverage.status ?? null,
      dataFromS: c.result?.coverage.coveredFromS, dataToS: c.result?.coverage.coveredToS, distanceMode: c.result?.distanceMode,
      gapsInside: c.result?.coverage.gapsInside, indicatorsMissing: c.result?.coverage.indicators.filter((i) => i.missing.length).map((i) => ({ indicator: i.key, missing: i.missing })),
      indicatorsAbsent: c.result?.coverage.absent,
      omitted: c.result?.omittedFields, checks: c.result?.checks.map((k) => ({ id: k.id, ok: k.ok })), excluded: c.excludedReason ?? null,
      editorFeedback: (() => { const clip = p.clips.find((x) => x.name === c.name); const fb = clip && currentFeedback(clip); return fb ? { answer: fb.answer, reason: fb.reason ?? null, selfReported: true } : null; })(),
    })),
  });

  const zip = async () => {
    const z = new JSZip();
    for (const c of generated) {
      z.file(c.result!.fileName!, c.result!.bytes!);
      if (c.result!.gpx) z.file(c.result!.gpx.fileName, c.result!.gpx.xml);
    }
    z.file(t('relatorio_pacetake.txt'), reportText());
    z.file(t('manifesto_pacetake.json'), JSON.stringify(manifest(), null, 2));
    const blob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    await save(blob, `${act.fileName.replace(/\.fit$/i, '')}_pacetake_${dest.fileSuffix}.zip`, 'zip', generated);
  };

  const ANSWER_TEXT = { worked: () => t('funcionou'), failed: () => t('não funcionou'), untested: () => t('não testei') };
  const feedbackText = (fb: FeedbackT) => `PaceTake ${APP_VERSION} · ${dest.label} · ${ANSWER_TEXT[fb.answer]()}${fb.reason ? ' · ' + t(reasonLabel(fb.reason) ?? fb.reason) : ''}${fb.appVersion ? ' · ' + t('versão {v}', { v: fb.appVersion }) : ''}${fb.os ? ' · ' + fb.os : ''}`;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 tabIndex={-1}>{t('Baixe e use os arquivos.')}</h1>
          <p className="lead">{t('Um arquivo por gravação, já com o ajuste aplicado para {dest}.', { dest: dest.label })}</p>
        </div>
        <label className="field" style={{ minWidth: 220 }}>{t('Destino')}
          <select value={p.destination!} onChange={(e) => update((x) => ({ ...x, destination: e.target.value as typeof x.destination }))}>
            {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
        </label>
      </div>

      {/* anúncio de progresso para leitores de tela (RF-11) */}
      <p className="sr-only" aria-live="polite">{!props.processing && generated.length > 0 ? t('{n} arquivo(s) FIT gerado(s), com a estrutura validada.', { n: generated.length }) : ''}</p>
      {props.processing && (
        <div className="card stack-sm" aria-live="polite">
          <div className="row between"><strong>{t('Gerando {done} de {total}…', { done: props.processing.done, total: props.processing.total })}</strong><button className="btn small" onClick={props.cancel}>{t('Cancelar')}</button></div>
          <div className="progress"><div style={{ width: `${(props.processing.done / Math.max(1, props.processing.total)) * 100}%` }} /></div>
        </div>
      )}

      <div className="grid-side">
        <div className="stack">
          <div className="card stack-sm">
            <h3>{t('Resumo')}</h3>
            <p className="small">{t('{n} de {total} clipe(s) serão gerados.', { n: eligible.length, total: p.clips.length })}</p>
            {excluded.length > 0 && (
              <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                {excluded.map((c) => <li key={c.id}><strong>{c.name}</strong>: {excludeReason(c)}</li>)}
              </ul>
            )}
            {pendingGen.length > 0 && (
              <button className="btn primary" disabled={!!props.processing} onClick={() => props.generate(pendingGen.map((c) => c.id))}>
                {generated.length ? t('Gerar novamente ({n})', { n: pendingGen.length }) : pendingGen.length > 1 ? t('Gerar {n} arquivos FIT', { n: pendingGen.length }) : t('Gerar arquivo FIT')}
              </button>
            )}
            {generated.length > 0 && (
              <div className="row">
                <button className={`btn ${pendingGen.length ? '' : 'primary'}`} disabled={!!props.processing} onClick={zip}>{t('Baixar tudo (ZIP)')}</button>
                <button className="btn ghost small" onClick={() => save(new Blob([reportText()], { type: 'text/plain;charset=utf-8' }), t('relatorio_pacetake.txt'), 'report')}>{t('Relatório')}</button>
              </div>
            )}
            {dlMsg && <Notice tone="info" title={tx(dlMsg)} />}
            {inClaudeArtifact() && generated.length > 0 && (
              <Notice tone="warn" title={t('Aqui no Claude, cada arquivo é salvo dentro de um .zip.')}>
                {t('Extraia o .zip antes de importar: o {dest} não abre ZIP. No celular, é mais simples abrir o PaceTake pelo link público, que salva o .fit direto:', { dest: dest.label })} <a href={APP_URL} target="_blank" rel="noreferrer">{APP_URL.replace('https://', '')}</a>
              </Notice>
            )}
            <p className="xs muted">{t('O ZIP precisa ser extraído antes de importar. Os originais não são alterados.')}</p>
          </div>
          <div className="card stack-sm">
            <h3>{t('Como usar no {dest}', { dest: dest.label })}</h3>
            <div className="compat-line small" id="compat-status">
              <Pill tone={COMPAT_TONE[compatOf(dest.id).status]}>{t(COMPAT_LABEL[compatOf(dest.id).status])}</Pill>{' '}
              {t(compatOf(dest.id).summary)}
            </div>
            <ol className="steps-list small">{dest.importSteps.map((s) => <li key={s}>{t(s)}</li>)}</ol>
            {dest.notes.map((n) => <p key={n} className="xs muted">• {t(n)}</p>)}
          </div>
        </div>

        <section className="card side-main" aria-labelledby="files-h">
          <h2 id="files-h" className="sr-only">{t('Arquivos por clipe')}</h2>
          {eligible.length === 0 && <Notice tone="warn" title={t('Nenhum clipe elegível.')}>{t('Volte para Conferir sincronização e revise os horários.')}</Notice>}
          {eligible.map((c) => {
            const r = fresh(c) ? c.result : undefined;
            const status = props.processing && !r ? 'processando' : statuses.get(c.id)!;
            const fb = currentFeedback(c);
            const oldFb = c.feedback && !fb && c.feedback.answer !== 'untested' ? c.feedback : undefined;
            return (
              <div key={c.id} className="result-row">
                <div className="stack-sm">
                  <div className="row"><span className="kind video">{c.name}</span><StatusPill status={status} />
                    {r?.ok && (fb?.answer === 'worked' ? <Pill tone="success">{t('Funcionou no {dest} (informado por você)', { dest: dest.label })}</Pill>
                      : fb?.answer === 'failed' ? <Pill tone="error">{t('Não funcionou no {dest} (informado por você)', { dest: dest.label })}</Pill>
                      : <Pill tone="neutral">{t('Falta testar no {dest}', { dest: dest.label })}</Pill>)}
                  </div>
                  <span className="small muted num">{fmtInstant(c.confirmed!.startMs, c.confirmed!.timeZone, true)} · {fmtDur(c.durationS!)} · {t('ajuste {d}', { d: fmtDelta(effectiveDelta(p, c)) })}</span>
                  {r?.ok && (
                    <>
                      <span className="small fname"><strong className="num">{r.fileName}</strong></span>
                      <Notice tone="success" title={r.gpx ? t('FIT gerado, com a estrutura validada, e GPX alternativo.') : t('FIT gerado, com a estrutura validada.')}>
                        {t('A validação é interna: ainda falta confirmar no {dest}. Importe o .fit e confira os dados no começo, no meio e no fim do vídeo.', { dest: dest.label })}
                        {r.gpx && <> {t('Se o app recusar o .fit, use o .gpx deste clipe ({n} pontos com GPS).', { n: r.gpx.pointCount })}</>}
                      </Notice>
                      {r.coverage.status === 'partial' && <span className="small">{t('Dados de {from} a {to} do vídeo; o restante fica sem dados.', { from: fmtDur(r.coverage.coveredFromS), to: fmtDur(r.coverage.coveredToS) })}</span>}
                      <span className="small muted">
                        {t('{n} registros', { n: r.recordCount })} · {r.fieldsUsed.map((k) => t(INDICATOR_LABEL[k])).join(', ')}
                        {r.distanceMode === 'relativa' && ` · ${t('distância começa em 0 neste trecho ({km} km)', { km: fmtDec((r.distanceTotalM ?? 0) / 1000, 2) })}`}
                        {r.distanceMode === 'omitida' && ` · ${t('distância omitida (reinício não interpretado)')}`}
                      </span>
                      <details>
                        <summary>{t('Verificações e alterações')}</summary>
                        <ul className="checks">{r.checks.map((k) => <li key={k.id} className={k.ok ? '' : 'fail'}>{tx(k.label)}{k.detail ? ` (${tx(k.detail)})` : ''}</li>)}</ul>
                        {r.omittedFields.length > 0 && <p className="xs muted" style={{ marginTop: 8 }}>{t('Não incluídos: {list}.', { list: r.omittedFields.map(tx).join(', ') })}</p>}
                        <p className="xs muted">{t('Validação interna. A importação no destino só é confirmada por você.')}</p>
                      </details>
                      {oldFb && <span className="xs muted">{t('Retorno anterior, de outra versão do arquivo: {answer}.', { answer: ANSWER_TEXT[oldFb.answer]() })}</span>}
                      <Feedback dest={dest.label} fb={fb} open={downloaded[c.id] === c.resultKey} onChange={(next) => updateClip(c.id, (x) => ({ ...x, feedback: { ...next, sent: undefined, key: resultKey(p, x) ?? undefined } }))}
                        summary={fb ? feedbackText(fb) : ''} copied={copied === c.id}
                        onCopy={async () => { setCopied(fb && (await copyText(feedbackText(fb))) ? c.id : `fail:${c.id}`); }} copyFailed={copied === `fail:${c.id}`}
                        onSend={() => { if (fb && sendFeedback({ dest: dest.id, answer: fb.answer, reason: fb.reason, os: fb.os, editorVersion: fb.appVersion })) updateClip(c.id, (x) => ({ ...x, feedback: { ...fb, sent: true } })); }} />
                    </>
                  )}
                  {r && !r.ok && <Notice tone="error" title={r.failed ? t('Falha ao gerar este clipe') : t('Erro de exportação')}>{r.blockedReason ? tx(r.blockedReason) : ''} {r.checks.filter((k) => !k.ok).map((k) => tx(k.label)).join(', ')}{r.failed ? ' ' + t('Os outros clipes não são afetados.') : ''}</Notice>}
                </div>
                <div>
                  {r?.ok && (
                    <div className="dl-actions">
                      <button className="btn" onClick={() => save(new Blob([r.bytes! as BlobPart], { type: 'application/octet-stream' }), r.fileName!, 'fit', [c])}>{t('Baixar FIT')}</button>
                      {r.gpx && <button className="btn ghost small" onClick={() => save(new Blob([r.gpx!.xml], { type: 'application/gpx+xml' }), r.gpx!.fileName, 'gpx', [c])}>{t('Baixar GPX (alternativa)')}</button>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </div>

      <div className="footer-bar" style={{ margin: '0 -24px -24px' }}>
        <button className="btn ghost" onClick={() => props.setStep(1)}>{t('Revisar horários')}</button>
        <span className="small muted">{t('Alterar horário, ajuste ou destino invalida o arquivo anterior daquele clipe. A geração sempre parte do FIT original.')}</span>
      </div>
    </>
  );
}

/** "Funcionou no editor?" (RF-14): resposta autorrelatada, presa à versão do arquivo; nada é enviado sem a pessoa pedir.
 * Com estatísticas configuradas no site, a pessoa pode enviar o retorno anônimo; sem isso, copia o resumo. */
function Feedback({ dest, fb, open, onChange, onCopy, copied, copyFailed, summary, onSend }: {
  dest: string; fb?: FeedbackT; open: boolean; onChange: (f: FeedbackT) => void; onCopy: () => void; copied: boolean; copyFailed: boolean; summary: string; onSend: () => void;
}) {
  const answered = fb && fb.answer !== 'untested';
  return (
    <details open={open || !!fb} className="feedback">
      <summary>{t('Funcionou no {dest}?', { dest })}</summary>
      <div className="stack-sm" style={{ marginTop: 8 }}>
        <div className="row" role="radiogroup" aria-label={t('Funcionou no {dest}?', { dest })}>
          <button className="btn small" role="radio" aria-checked={fb?.answer === 'worked'} onClick={() => onChange({ ...fb, answer: 'worked', reason: undefined })}>{t('Sim, os dados apareceram no tempo certo')}</button>
          <button className="btn small" role="radio" aria-checked={fb?.answer === 'failed'} onClick={() => onChange({ ...fb, answer: 'failed' })}>{t('Não funcionou')}</button>
          <button className="btn small ghost" role="radio" aria-checked={fb?.answer === 'untested'} onClick={() => onChange({ ...fb, answer: 'untested', reason: undefined })}>{t('Ainda não testei')}</button>
        </div>
        {fb?.answer === 'failed' && (
          <label className="field">{t('Motivo')}
            <select value={fb.reason ?? ''} onChange={(e) => onChange({ ...fb, reason: e.target.value || undefined })}>
              <option value="">{t('Escolha')}</option>{FEEDBACK_REASONS.map((r) => <option key={r.id} value={r.id}>{t(r.label)}</option>)}
            </select>
          </label>
        )}
        {fb && fb.answer !== 'untested' && (
          <div className="grid-2" style={{ gap: 12 }}>
            <label className="field">{t('Versão do app (opcional)')}<input type="text" value={fb.appVersion ?? ''} onChange={(e) => onChange({ ...fb, appVersion: e.target.value })} /></label>
            <label className="field">{t('Sistema (opcional)')}<input type="text" value={fb.os ?? ''} onChange={(e) => onChange({ ...fb, os: e.target.value })} placeholder="iOS 19, Android 16…" /></label>
          </div>
        )}
        {fb && (
          <div className="row">
            {answered && feedbackSendable() && (fb.sent
              ? <span className="small" role="status">{t('Retorno enviado. Obrigado!')}</span>
              : <button className="btn small" onClick={onSend}>{t('Enviar retorno anônimo')}</button>)}
            <button className="btn small ghost" onClick={onCopy}>{copied ? t('Copiado') : t('Copiar resumo do retorno')}</button>
            <span className="xs muted">{answered && feedbackSendable()
              ? t('Nada é enviado sem você tocar em Enviar. O envio leva só o editor, o resultado, o motivo, o número da versão e o tipo de sistema; nada de arquivos, nomes, rotas ou horários.')
              : t('Nada é enviado automaticamente. O resumo não inclui arquivos, rotas ou horários.')}</span>
          </div>
        )}
        {copyFailed && <p className="xs">{t('Não deu para copiar automaticamente. Selecione o texto:')} <code className="copy-text">{summary}</code></p>}
        {fb?.answer === 'worked' && SUPPORT_URL && (
          <p className="small support-line">{t('Que bom que funcionou! O PaceTake é gratuito; se ele te ajudou, você pode apoiar o projeto.')} <NewTab href={SUPPORT_URL}>{t('Apoie o PaceTake')}</NewTab></p>
        )}
      </div>
    </details>
  );
}
