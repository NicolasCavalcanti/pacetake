import { useEffect, useRef, useState } from 'react';
import { DESTINATIONS, destinationById } from '../core/destinations';
import { SPORT_LABEL } from '../core/fit';
import { COMMON_ZONES, fmtDateBR, fmtTimeHMS, parseDateBR, parseTimeHMS, zoneForOffset, zoneLabel, type StartSource } from '../core/startTime';
import { INDICATOR_LABEL, type DestinationId } from '../core/types';
import { fmtDur, fmtInstant, fmtOffset, listTimeZones, parseDur, resolveLocal, tzOffsetMinutes } from '../core/time';
import { NeedsPanel, Notice, Pill, StatusPill } from './common';
import { TimeHelp } from './TimeHelp';
import { isGalleryPickerName, parseCameraName, wallFromOriginalName } from '../core/naming';
import { destinationMismatch, isTimed, originLabel, type Clip } from './model';
import {
  applyDraft, applyZoneToPending, canRestore, coverageOf, editorBase, editorSig, initialDraft, isBlocked, liveDraft, localTimeIssue, needsOnlyZone, noneText,
  pendingText, restoreExtracted, type DraftField, type StepCtx, type TimeDraft,
} from './project';
import { fmtInt, t, tk, tx } from '../i18n';

/** Seletor de fuso com nome amigável e deslocamento (RNF08). Sem valor padrão presumido. */
export function ZoneSelect({ value, onChange, at, id, placeholder = t('Escolha o fuso') }: { value: string; onChange: (v: string) => void; at: number; id?: string; placeholder?: string }) {
  const all = listTimeZones();
  const common = new Set(COMMON_ZONES.map((z) => z.id));
  const named = (z: string) => COMMON_ZONES.find((c) => c.id === z)?.label;
  const label = (z: string) => `${named(z) ? t(named(z)!) : z.replace(/_/g, ' ')} (${fmtOffset(tzOffsetMinutes(z, at))})`;
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="" disabled>{placeholder}</option>
      <optgroup label={t('Mais usados')}>{COMMON_ZONES.map((z) => <option key={z.id} value={z.id}>{label(z.id)}</option>)}</optgroup>
      <optgroup label={t('Todos')}>{all.filter((z) => !common.has(z)).map((z) => <option key={z} value={z}>{label(z)}</option>)}</optgroup>
      {value && !all.includes(value) && !common.has(value) && <option value={value}>{label(value)}</option>}
    </select>
  );
}

/** Nome amigável de um fuso, no idioma atual (ou o identificador IANA). */
export const zoneName = zoneLabel;
const SOURCE_LABEL = { name: tk('Nome original do arquivo (horário local da câmera)'), meta: tk('Metadado creation_time (o arquivo não diz o fuso)') } as const;
const DURATION_SOURCE = { metadados: tk('metadados'), manual: tk('manual') } as const;

/** Instante de referência para mostrar o deslocamento dos fusos (horário de verão). */
const refInstant = (p: StepCtx['p'], c?: Clip) =>
  p.activity?.sessionStart ?? (c?.pending?.date ? Date.UTC(c.pending.date.y, c.pending.date.mo - 1, c.pending.date.d, 12) : Date.now());

export function StepDiagnosis(props: StepCtx & { onFit: (f: File) => void }) {
  const { p, update, statuses } = props;
  const act = p.activity;
  const dest = p.destination ? destinationById(p.destination) : null;
  const sel = p.clips.find((c) => c.id === p.focusClipId) ?? p.clips.find((c) => !isTimed(c)) ?? p.clips[0];
  // fixa a seleção: aplicar o horário não faz o editor pular para outro clipe
  useEffect(() => { if (sel && sel.id !== p.focusClipId) update((x) => ({ ...x, focusClipId: sel.id })); }, [sel?.id, p.focusClipId, update]);
  const [bulkTz, setBulkTz] = useState('');
  const onlyZone = p.clips.filter(needsOnlyZone);
  const actZone = act && act.localOffsetMin !== undefined ? zoneForOffset(act.localOffsetMin, act.sessionStart) : null;
  const fitRef = useRef<HTMLInputElement>(null);
  const blocked = isBlocked(props.nextNeeds);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Confira os horários.')}</h1>
          <p className="lead">{t('O início de cada vídeo vem dos metadados. Só pedimos o que não foi possível ler.')}</p>
        </div>
        <label className="field" style={{ minWidth: 220 }}>{t('Destino')}
          <select id="dest-select" value={p.destination ?? ''} onChange={(e) => update((x) => ({ ...x, destination: e.target.value as DestinationId }))}>
            <option value="" disabled>{t('Escolha o destino')}</option>
            {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
        </label>
      </div>

      <div className="grid-side">
        <div className="stack side-info">
          {act ? (
            <div className="card stack-sm" id="sec-activity">
              <span className="kind activity">{t('Atividade FIT')}</span>
              <strong style={{ overflowWrap: 'anywhere' }}>{act.fileName}</strong>
              <table className="kv num"><tbody>
                <tr><td>{t('Esporte')}</td><td>{SPORT_LABEL[act.sport] ? t(SPORT_LABEL[act.sport]) : act.sport}</td></tr>
                <tr><td>{t('Início')}</td><td>{fmtInstant(act.sessionStart, p.timeZone, true)}</td></tr>
                <tr><td>{t('Fim')}</td><td>{fmtInstant(act.sessionEnd, p.timeZone, true)}</td></tr>
                <tr><td>{t('Tempo decorrido')}</td><td>{fmtDur(act.elapsedS, true)}</td></tr>
                <tr><td>{t('Tempo ativo')}</td><td>{act.timerS !== undefined ? fmtDur(act.timerS, true) : t('não informado')}</td></tr>
                <tr><td>{t('Registros')}</td><td>{t('{n} (a cada ~{s} s)', { n: fmtInt(act.records.length), s: act.medianIntervalS })}</td></tr>
                <tr><td>{t('Pausas')}</td><td>{act.pauses.length ? act.pauses.map((x) => `${fmtInstant(x.start, p.timeZone)} (${fmtDur((x.end - x.start) / 1000)})`).join(', ') : t('nenhuma')}</td></tr>
                <tr><td>{t('Intervalos sem amostras')}</td><td>{act.gaps.length ? act.gaps.map((g) => `${fmtInstant(g.start, p.timeZone)} (${fmtDur((g.end - g.start) / 1000)})`).join(', ') : t('nenhum')}</td></tr>
              </tbody></table>
              <div className="stack-sm">
                <span className="small muted">{t('Indicadores encontrados')}</span>
                <div className="row" style={{ gap: 6 }}>
                  {act.indicators.map((i) => <Pill key={i.key} tone={dest?.indicators.includes(i.key) ? 'info' : 'neutral'}>{t(INDICATOR_LABEL[i.key])}</Pill>)}
                </div>
                {dest && <span className="xs muted">{t('Presença no FIT não garante exibição no {dest}; a confirmação vem do teste no destino.', { dest: dest.label })}</span>}
              </div>
              {act.warnings.map((w) => <Notice key={w} tone="warn" title={t('Atenção')}>{tx(w)}</Notice>)}
              <label className="field" style={{ marginTop: 8 }}>{t('Fuso de exibição dos horários')}
                <ZoneSelect value={p.timeZone} onChange={(v) => update((x) => ({ ...x, timeZone: v }))} at={act.sessionStart} />
              </label>
              <span className="xs muted">{t('Só muda como os horários aparecem; não altera nenhum instante nem o ajuste.')}</span>
            </div>
          ) : (
            <div className="card stack-sm" id="sec-activity">
              <span className="kind activity">{t('Atividade FIT')}</span>
              {p.fitLoading ? <Notice tone="info" title={t('Lendo a atividade…')}>{t('Conferindo estrutura, sessão e registros.')}</Notice> : (
                <>
                  {p.fitError
                    ? <Notice tone="error" title={t('Não foi possível usar este arquivo.')}>{tx(p.fitError.message)}{p.fitError.detail && <div className="xs muted">{t('Detalhe: {detail}', { detail: tx(p.fitError.detail) })}</div>}</Notice>
                    : <p className="small muted">{t('Ainda não selecionada. Você pode informar os horários dos vídeos agora; a atividade é necessária para sincronizar.')}</p>}
                  <input ref={fitRef} type="file" className="sr-only" tabIndex={-1} aria-hidden="true"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) props.onFit(f); e.target.value = ''; }} />
                  <button className="btn" style={{ justifySelf: 'start' }} onClick={() => fitRef.current?.click()}>{t('Selecionar arquivo FIT')}</button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="stack side-main">
          <div className="card stack-sm" id="sec-footage">
            <strong>{t('Os vídeos são os originais da câmera?')}</strong>
            <p className="xs muted">{t('Filmagem original, em velocidade normal. Câmera lenta, timelapse e vídeos editados ou reexportados não são suportados.')}</p>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn small" aria-pressed={p.footageOk === true} onClick={() => update((x) => ({ ...x, footageOk: true }))}>{t('Sim, originais')}</button>
              <button className="btn small" aria-pressed={p.footageOk === false} onClick={() => update((x) => ({ ...x, footageOk: false }))}>{t('Não ou não sei')}</button>
            </div>
            {p.footageOk === false && <Notice tone="error" title={t('Este fluxo precisa da filmagem original.')}>{t('Selecione os arquivos copiados direto da câmera. Vídeos editados perdem a referência de horário.')}</Notice>}
          </div>

          {onlyZone.length > 0 && (
            <div className="notice warn stack-sm" role="status">
              <strong>{onlyZone.length === 1 ? t('Falta só o fuso de 1 clipe.') : t('Falta só o fuso de {n} clipes.', { n: onlyZone.length })}</strong>
              <span className="small">{t('Data e horário foram lidos dos metadados. Informe em qual fuso a câmera gravou; o restante não precisa ser digitado.')}</span>
              <div className="row" style={{ alignItems: 'end' }}>
                <label className="field" style={{ flex: 1, minWidth: 220 }}>{t('Fuso da gravação')}
                  <ZoneSelect value={bulkTz} onChange={setBulkTz} at={refInstant(p, onlyZone[0])} />
                </label>
                <button className="btn" disabled={!bulkTz} onClick={() => {
                  const r = applyZoneToPending(p, bulkTz, props.drafts);
                  update(() => r.p);
                  for (const id of Object.keys(props.drafts)) if (!(id in r.drafts)) props.setDraft(id, null);
                }}>{t('Aplicar')}</button>
              </div>
              {act && actZone && !bulkTz && (
                <button className="btn small ghost" style={{ justifySelf: 'start' }} onClick={() => setBulkTz(actZone)}>
                  {t('Usar o fuso registrado na atividade ({off})', { off: fmtOffset(act.localOffsetMin!) })}
                </button>
              )}
            </div>
          )}
          <div className="clip-list" role="list">
            {p.clips.map((c) => (
              <button key={c.id} className="clip-item" aria-pressed={c.id === sel?.id} onClick={() => update((x) => ({ ...x, focusClipId: c.id }))} role="listitem">
                <span className="row between"><span className="n">{c.name}</span><StatusPill status={statuses.get(c.id)!} /></span>
                <span className="small muted num">
                  {c.confirmed && !c.editing ? `${fmtInstant(c.confirmed.startMs, c.confirmed.timeZone, true)} (${fmtOffset(tzOffsetMinutes(c.confirmed.timeZone, c.confirmed.startMs))})` : c.pending?.date && c.pending.time && !c.editing ? `${t('Lido do arquivo: {when}', { when: `${fmtDateBR(c.pending.date)} ${fmtTimeHMS(c.pending.time)}` })} · ${pendingText(c)}` : pendingText(c).replace(/^./, (m) => m.toUpperCase())}
                  {c.durationS ? ` · ${fmtDur(c.durationS)}` : ''}
                </span>
              </button>
            ))}
          </div>
          {sel && <ClipTimeEditor key={editorSig(sel)} {...props} clip={sel} />}
        </div>
      </div>

      <NeedsPanel needs={props.nextNeeds} attempted={props.attempted} target={t('Sincronização')} onAction={props.runAction} />
      <div className="footer-bar" style={{ margin: '0 -24px -24px' }}>
        <button className="btn ghost" onClick={() => props.setStep(0)}>{t('Voltar')}</button>
        <span className="small muted">{blocked ? t('Resolva os itens acima para sincronizar.') : t('Horários digitados são aplicados ao continuar.')}</span>
        <button className="btn primary" onClick={() => props.go(2)}>{t('Sincronizar')}</button>
      </div>
    </>
  );
}

/** Formulário condicional (seção 4.3): mostra o que foi lido e pede só o que falta; "Editar horário" preserva o extraído. */
export function ClipTimeEditor({ p, updateClip, clip, drafts, setDraft }: StepCtx & { clip: Clip }) {
  const act = p.activity;
  const at = refInstant(p, clip);
  const editing = clip.editing;
  const pend = clip.pending;
  const base = editorBase(clip);
  const d = liveDraft(clip, drafts) ?? initialDraft(clip);
  const set = (patch: Partial<TimeDraft>) => {
    const next: TimeDraft = { ...d, ...patch, sig: editorSig(clip) };
    // outra data, hora ou fuso: a escolha entre horários repetidos vale de novo só se for feita de novo
    if (!('occ' in patch) && (patch.date !== undefined || patch.time !== undefined || patch.tz !== undefined)) delete next.occ;
    setDraft(clip.id, next);
  };
  const needs = new Set(editing ? [] : pend?.needs ?? []);
  const [open, setOpen] = useState<Partial<Record<DraftField, boolean>>>({});
  const [err, setErr] = useState<string | null>(null);

  // data, horário e fuso ficam sempre editáveis; só a duração lida aparece como valor com "Alterar"
  const showField = (k: DraftField) => k !== 'duration' || editing || needs.has(k) || !!open[k] || !clip.durationS;
  const review = !editing && !!pend?.review;
  const mark = (k: 'date' | 'time' | 'tz') => (review && k !== 'tz' ? tk('confira no app da câmera')
    : needs.has(k) || (k === 'tz' ? !base.tz : k === 'date' ? !base.date : !base.time) ? tk('necessário')
    : editing ? '' : tk('lido do arquivo'));
  const cov = coverageOf(p, clip);
  const needsInput = !clip.confirmed || !clip.durationS;
  // sem o nome original da câmera (cópia da galeria ou cadastro manual), a hora com segundos vem do nome original
  const noCameraName = !parseCameraName(clip.name).wall;
  const fromGallery = isGalleryPickerName(clip.name);
  const secondsZero = noCameraName && /:00$/.test(d.time);
  const camBrand = parseCameraName(clip.name).brand;
  const helpBrand = camBrand === 'dji' || camBrand === 'insta360' ? camBrand : p.destination === 'mimo' ? 'dji' : 'insta360';

  const apply = () => {
    const r = applyDraft(clip, d);
    if (!r.ok) { setErr(r.error); setOpen((o) => ({ ...o, [r.field]: true })); return; }
    setErr(null);
    setDraft(clip.id, null);
    updateClip(clip.id, (c) => { const r2 = applyDraft(c, d); return r2.ok ? r2.clip : c; });
  };

  // horário de verão: horário inexistente ou repetido no fuso escolhido pede decisão explícita (RF-03)
  const dt0 = parseDateBR(d.date), tm0 = parseTimeHMS(d.time);
  const dst = dt0 && tm0 && d.tz ? localTimeIssue(dt0, tm0, d.tz) : null;
  const endPreview = (() => {
    const dur = parseDur(d.dur);
    if (!dt0 || !tm0 || !d.tz || dur === null || !(dur > 0)) return null;
    const loc = resolveLocal({ ...dt0, ...tm0 }, d.tz);
    const s = loc.kind === 'ok' ? loc.instant : loc.kind === 'ambiguous' && d.occ ? (d.occ === 'first' ? loc.earlier : loc.later) : null;
    if (s === null) return null;
    return { end: s + dur * 1000, utc: new Date(s).toISOString().replace('.000Z', ' UTC').replace('T', ' '), off: fmtOffset(tzOffsetMinutes(d.tz, s)) };
  })();
  const useSource = (s: StartSource) => set({ date: fmtDateBR(s.date), time: fmtTimeHMS(s.time) });

  return (
    <div className="card stack" id="clip-editor">
      <div className="row between">
        <div>
          <span className="kind video">{t('Clipe de vídeo')}</span>
          <h3 style={{ overflowWrap: 'anywhere' }}>{clip.name}</h3>
        </div>
        {clip.meta?.ok && <span className="small muted num">{clip.meta.videoCodec?.toUpperCase()} {clip.meta.width ? `· ${clip.meta.width}×${clip.meta.height}` : ''} {clip.meta.fps ? `· ${t('{n} qps', { n: clip.meta.fps })}` : ''}</span>}
      </div>
      {clip.signals.map((s) => <Notice key={s} tone="warn" title={t('Confira a gravação')}>{tx(s)}</Notice>)}
      {destinationMismatch(clip, p.destination) && <Notice tone="warn" title={t('Confira o destino')}>{destinationMismatch(clip, p.destination)}</Notice>}
      {clip.metaStatus === 'reading' && <Notice tone="info" title={t('Lendo metadados do vídeo…')} />}

      {clip.confirmed && !editing && clip.durationS ? (
        <div className="stack-sm">
          <Notice tone="info" title={originLabel(clip.confirmed)}>
            <span className="num">{fmtInstant(clip.confirmed.startMs, clip.confirmed.timeZone, true)} · {zoneName(clip.confirmed.timeZone)} ({fmtOffset(tzOffsetMinutes(clip.confirmed.timeZone, clip.confirmed.startMs))})</span>
            {clip.confirmed.zoneInferred && clip.confirmed.fields.tz === 'auto' && (
              <div className="xs muted" style={{ marginTop: 4 }}>{t('O instante vem do metadado em UTC; o fuso foi deduzido pela diferença para o nome do arquivo ({off}). Se a câmera estava em outro fuso com o mesmo deslocamento, troque o fuso: o instante não muda.', { off: fmtOffset(tzOffsetMinutes(clip.confirmed.timeZone, clip.confirmed.startMs)) })}</div>
            )}
          </Notice>
          <table className="kv num"><tbody>
            <tr><td>{t('Fim calculado')}</td><td>{fmtInstant(clip.confirmed.startMs + clip.durationS * 1000, clip.confirmed.timeZone, true)}</td></tr>
            <tr><td>{t('Duração')}</td><td>{fmtDur(clip.durationS)}{clip.durationSource ? ` (${t(DURATION_SOURCE[clip.durationSource])})` : ''}</td></tr>
            {clip.extractedRaw && <tr><td>{t('Valor lido')}</td><td>{tx(clip.extractedRaw)}</td></tr>}
          </tbody></table>
          {cov?.status === 'none' && <Notice tone="error" title={cov.noneReason === 'nodata' ? t('Não há medições no trecho deste clipe.') : t('Este clipe está fora da atividade.')}>{noneText(cov)}</Notice>}
          {cov?.status === 'partial' && <Notice tone="warn" title={t('Cobertura parcial')}>{t('Há dados de {from} a {to} deste vídeo. Confira na sincronização.', { from: fmtDur(cov.coveredFromS), to: fmtDur(cov.coveredToS) })}</Notice>}
          <div className="row">
            <button className="btn small" onClick={() => updateClip(clip.id, (c) => ({ ...c, editing: true }))}>{t('Alterar data ou horário')}</button>
            {canRestore(clip) && <button className="btn small ghost" onClick={() => { setDraft(clip.id, null); updateClip(clip.id, restoreExtracted); }}>{t('Voltar ao valor lido do arquivo')}</button>}
          </div>
        </div>
      ) : (
        <div className="stack">
          {!editing && pend && (
            <Notice tone="warn" title={pend.review ? t('Confira o início deste vídeo.') : pend.needs.includes('date') ? t('Não conseguimos identificar quando este vídeo começou.') : t('Falta pouco para usar o horário lido.')}>
              {tx(pend.reason)}
              {pend.alternatives && (
                <div className="stack-sm" style={{ marginTop: 8 }} id="start-sources">
                  <span className="small"><strong>{t('Início a confirmar: as duas origens do arquivo')}</strong></span>
                  {pend.alternatives.map((s) => (
                    <div key={s.from} className="row between source-row">
                      <span className="small"><span className="num" style={{ fontWeight: 600 }}>{fmtDateBR(s.date)} {fmtTimeHMS(s.time)}</span> · {t(SOURCE_LABEL[s.from])}</span>
                      <button type="button" className="btn small" onClick={() => useSource(s)}>{t('Usar este')}</button>
                    </div>
                  ))}
                  <span className="xs muted">{t('Nenhuma das duas é presumida correta. Confira o início no app da câmera ou no editor e escolha, ou digite o valor certo abaixo.')}</span>
                </div>
              )}
            </Notice>
          )}
          {editing && <Notice tone="info" title={t('Alterando data ou horário')}>{t('O valor lido do arquivo fica guardado. A geração deste clipe fica suspensa até você aplicar ou cancelar.')}</Notice>}
          {clip.ext === 'insv' && needsInput && <p className="small muted">{t('INSV sem leitura automática: informe o início e a duração exibidos no editor Insta360; você pode gerar o FIT sem reproduzir este arquivo aqui.')}</p>}
          {fromGallery && (
            <Notice tone="warn" title={t('Este vídeo veio da galeria, sem o nome original.')}>
              {t('A galeria do celular troca o nome do vídeo por um número, e a data e a hora do nome se perdem. Copie o nome original no app da câmera e cole abaixo: a data e a hora, com segundos, são preenchidas sozinhas.')}
            </Notice>
          )}
          {noCameraName && <OriginalNameField onWall={(w) => set({ date: fmtDateBR(w), time: fmtTimeHMS(w) })} />}

          <div className="grid-2" style={{ gap: 12 }}>
            <FieldOrValue label={t('Dia da gravação (data)')} note={mark('date')} show value="" onOpen={() => undefined}>
              <input type="text" inputMode="numeric" value={d.date} onChange={(e) => set({ date: maskDate(e.target.value) })} placeholder={t('DD/MM/AAAA')} aria-label={t('Dia da gravação, DD/MM/AAAA')} />
            </FieldOrValue>
            <FieldOrValue label={t('Horário de início da gravação')} note={mark('time')} show value="" onOpen={() => undefined}>
              <input type="text" inputMode="numeric" value={d.time} onChange={(e) => set({ time: maskTime(e.target.value) })} placeholder={t('HH:MM:SS (ex.: 11:41:26)')} aria-label={t('Horário de início, HH:MM:SS')} />
              {secondsZero && <span className="xs seconds-hint">{t('Segundos em 00? O app Insta360 mostra só hora e minuto. Os segundos estão no nome do arquivo (VID_AAAAMMDD_HHMMSS), e um erro de poucos segundos já faz o app não achar os dados.')}</span>}
            </FieldOrValue>
            <FieldOrValue label={t('Fuso da gravação')} note={mark('tz')} show value="" onOpen={() => undefined}>
              <ZoneSelect value={d.tz} onChange={(v) => set({ tz: v })} at={at} />
            </FieldOrValue>
            <FieldOrValue label={t('Duração do vídeo')} note={!clip.durationS ? tk('necessário') : ''} show={showField('duration')} value={clip.durationS ? fmtDur(clip.durationS) : ''} onOpen={() => setOpen((o) => ({ ...o, duration: true }))}>
              <input type="text" inputMode="decimal" value={d.dur} onChange={(e) => set({ dur: e.target.value })} placeholder={t('mm:ss ou segundos')} />
            </FieldOrValue>
          </div>
          {!d.tz && act && act.localOffsetMin !== undefined && showField('tz') && (
            <button className="btn small ghost" style={{ justifySelf: 'start' }} onClick={() => set({ tz: zoneForOffset(act.localOffsetMin!, act.sessionStart) })}>{t('Usar o fuso registrado na atividade ({off})', { off: fmtOffset(act.localOffsetMin) })}</button>
          )}
          {dst && (
            <Notice tone={dst.kind === 'gap' ? 'error' : 'warn'} title={dst.kind === 'gap' ? t('Horário inexistente nesse fuso') : t('Horário repetido nesse fuso')}>
              {dst.text}
              {dst.kind === 'ambiguous' && (
                <div className="row" role="radiogroup" aria-label={t('Qual das duas ocorrências')} style={{ marginTop: 8 }}>
                  <button type="button" role="radio" aria-checked={d.occ === 'first'} className="btn small" onClick={() => set({ occ: 'first' })}>{t('A primeira ({off})', { off: fmtOffset(dst.offsets[0]) })}</button>
                  <button type="button" role="radio" aria-checked={d.occ === 'second'} className="btn small" onClick={() => set({ occ: 'second' })}>{t('A segunda ({off})', { off: fmtOffset(dst.offsets[1]) })}</button>
                </div>
              )}
            </Notice>
          )}
          {endPreview && <span className="small num">{t('Fim calculado: {end}', { end: fmtInstant(endPreview.end, d.tz, true) })} · {t('início em {utc} (deslocamento aplicado: {off})', { utc: endPreview.utc, off: endPreview.off })}</span>}
          <TimeHelp defaultOpen={!editing && !!pend && (pend.review || pend.needs.includes('date'))} brand={helpBrand} />
          {err && <Notice tone="error" title={tx(err)} />}
          <div className="row">
            <button className="btn" onClick={apply}>{t('Aplicar horário')}</button>
            {editing && <button className="btn ghost" onClick={() => { setDraft(clip.id, null); updateClip(clip.id, (c) => ({ ...c, editing: false })); }}>{t('Cancelar')}</button>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Campo para colar o nome original da câmera; preenche data e hora com segundos. */
function OriginalNameField({ onWall }: { onWall: (w: { y: number; mo: number; d: number; h: number; mi: number; s: number }) => void }) {
  const [v, setV] = useState('');
  const parsed = v.trim() ? wallFromOriginalName(v) : undefined;
  return (
    <label className="field" id="original-name">
      <span>{t('Nome original do arquivo')} <span className="muted" style={{ fontWeight: 400 }}>{t('· opcional, preenche data e hora com segundos')}</span></span>
      <input type="text" value={v} spellCheck={false} autoComplete="off" placeholder={t('Ex.: {name}', { name: 'VID_20261128_123047_00_003.insv' })}
        onChange={(e) => { setV(e.target.value); const r = wallFromOriginalName(e.target.value); if (r) onWall(r.wall); }} />
      {!v.trim() && <span className="xs muted">{t('No app Insta360: abra o vídeo no álbum, toque na engrenagem e em Informações do arquivo. No DJI Mimo: informações do vídeo.')}</span>}
      {parsed && <span className="xs" style={{ color: 'var(--success)', fontWeight: 600 }}>{t('Lido do nome: {date}, {time}. Confira o fuso abaixo.', { date: fmtDateBR(parsed.wall), time: fmtTimeHMS(parsed.wall) })}</span>}
      {v.trim() && !parsed && <span className="xs" style={{ color: 'var(--warn)', fontWeight: 600 }}>{t('Não reconheci este nome. Ele começa com VID_ (Insta360) ou DJI_ (DJI), seguido da data e da hora.')}</span>}
    </label>
  );
}

function FieldOrValue({ label, show, note, value, onOpen, children }: { label: string; show: boolean; note: string; value: string; onOpen: () => void; children: React.ReactNode }) {
  if (show) {
    const strong = note === 'necessário' || note.startsWith('confira');
    return (
      <label className="field">
        <span>{label}{note && <span style={{ color: strong ? 'var(--warn)' : 'var(--text-2)', fontWeight: strong ? 600 : 400 }}> · {t(note)}</span>}</span>
        {children}
      </label>
    );
  }
  return (
    <div className="field">
      <span>{label}</span>
      <div className="row" style={{ minHeight: 44 }}>
        <span className="num" style={{ fontWeight: 600 }}>{value}</span>
        <Pill tone="neutral">{t('lido')}</Pill>
        <button type="button" className="btn small" onClick={onOpen}>{t('Alterar')}</button>
      </div>
    </div>
  );
}

function maskDate(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('/');
}
function maskTime(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 6);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 6)].filter(Boolean).join(':');
}
