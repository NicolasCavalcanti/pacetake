import { useEffect, useState } from 'react';
import { candidateInstant, confirmSuggestions, coverageOf, suggestedCandidate, type StepCtx } from '../App';
import { destinationById } from '../core/destinations';
import { SPORT_LABEL } from '../core/fit';
import { activityWindow } from '../core/engine';
import { INDICATOR_LABEL } from '../core/types';
import { fmtDur, fmtInstant, fmtOffset, instantToWallClock, listTimeZones, parseDur, parseInputWall, tzOffsetMinutes, wallClockToInstant, wallToInput } from '../core/time';
import { Notice, Pill, StatusPill } from './common';
import { destinationMismatch, type Clip } from './model';

export function StepDiagnosis(props: StepCtx & { canNext: boolean }) {
  const { p, update, statuses } = props;
  const act = p.activity!;
  const dest = destinationById(p.destination!);
  const zones = listTimeZones();
  const [selId, setSelId] = useState(p.clips[0]?.id);
  const sel = p.clips.find((c) => c.id === selId) ?? p.clips[0];
  const tzOff = tzOffsetMinutes(p.timeZone, act.sessionStart);
  const tzMismatch = act.localOffsetMin !== undefined && act.localOffsetMin !== tzOff;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Confira os horários.</h1>
          <p className="lead">Verifique data, fuso e período registrado antes de continuar.</p>
        </div>
        <Pill tone="neutral">Destino: {dest.label}</Pill>
      </div>

      <div className="grid-side">
        <div className="stack">
          <div className="card stack-sm">
            <span className="kind activity">Atividade FIT</span>
            <strong style={{ overflowWrap: 'anywhere' }}>{act.fileName}</strong>
            <table className="kv num"><tbody>
              <tr><td>Esporte</td><td>{SPORT_LABEL[act.sport] ?? act.sport}</td></tr>
              <tr><td>Início</td><td>{fmtInstant(act.sessionStart, p.timeZone, true)}</td></tr>
              <tr><td>Fim</td><td>{fmtInstant(act.sessionEnd, p.timeZone, true)}</td></tr>
              <tr><td>Tempo decorrido</td><td>{fmtDur(act.elapsedS, true)}</td></tr>
              <tr><td>Tempo ativo</td><td>{act.timerS !== undefined ? fmtDur(act.timerS, true) : 'não informado'}</td></tr>
              <tr><td>Registros</td><td>{act.records.length.toLocaleString('pt-BR')} (a cada ~{act.medianIntervalS} s)</td></tr>
              <tr><td>Pausas</td><td>{act.pauses.length ? act.pauses.map((x) => `${fmtInstant(x.start, p.timeZone)} (${fmtDur((x.end - x.start) / 1000)})`).join(', ') : 'nenhuma'}</td></tr>
              <tr><td>Intervalos sem amostras</td><td>{act.gaps.length ? act.gaps.map((g) => `${fmtInstant(g.start, p.timeZone)} (${fmtDur((g.end - g.start) / 1000)})`).join(', ') : 'nenhum'}</td></tr>
            </tbody></table>
            <div className="stack-sm">
              <span className="small muted">Indicadores encontrados</span>
              <div className="row" style={{ gap: 6 }}>
                {act.indicators.map((i) => (
                  <Pill key={i.key} tone={dest.indicators.includes(i.key) ? 'info' : 'neutral'}>{INDICATOR_LABEL[i.key]}</Pill>
                ))}
              </div>
              <span className="xs muted">Presença no FIT não garante exibição no {dest.label}; a confirmação vem do teste no destino.</span>
            </div>
            {act.warnings.map((w) => <Notice key={w} tone="warn" title="Atenção" >{w}</Notice>)}
          </div>

          <div className="card stack-sm">
            <h3>Fuso horário</h3>
            <p className="small muted">Usado para ler horários locais dos vídeos e mostrar os horários. Não é um ajuste entre relógios.</p>
            <label className="field">Fuso das gravações
              <select value={p.timeZone} onChange={(e) => update((x) => ({ ...x, timeZone: e.target.value, timeZoneConfirmed: false }))}>
                {zones.map((z) => <option key={z}>{z}</option>)}
              </select>
            </label>
            <span className="small num">{p.timeZone}: {fmtOffset(tzOff)} na data da atividade{act.localOffsetMin !== undefined && ` · a atividade registra ${fmtOffset(act.localOffsetMin)}`}</span>
            {tzMismatch && <Notice tone="warn" title="O fuso escolhido difere do registrado na atividade.">Confira onde a gravação aconteceu antes de confirmar.</Notice>}
            <label className="check"><input type="checkbox" checked={p.timeZoneConfirmed} onChange={(e) => update((x) => ({ ...x, timeZoneConfirmed: e.target.checked }))} />Confirmo o fuso em que gravei os vídeos.</label>
          </div>

          <div className="card stack-sm">
            <h3>Os vídeos são originais?</h3>
            <p className="small muted">Use a filmagem original da câmera, em velocidade normal. Câmera lenta, timelapse e vídeos editados ou reexportados não são suportados.</p>
            <div className="row">
              <button className="btn small" aria-pressed={p.footageOk === true} onClick={() => update((x) => ({ ...x, footageOk: true }))}>Sim, originais</button>
              <button className="btn small" aria-pressed={p.footageOk === false} onClick={() => update((x) => ({ ...x, footageOk: false }))}>Não ou não sei</button>
            </div>
            {p.footageOk === false && <Notice tone="error" title="Este fluxo precisa da filmagem original.">Selecione os arquivos copiados direto da câmera. Vídeos editados perdem a referência de horário.</Notice>}
          </div>
        </div>

        <div className="stack">
          {(() => {
            const pending = p.clips.filter((c) => !c.confirmed && c.durationS && suggestedCandidate(p, c) >= 0);
            if (!pending.length) return null;
            return (
              <Notice tone="warn" title={`${pending.length} clipe(s) com horário sugerido pelos metadados`}
                action={<button className="btn small" onClick={() => update(confirmSuggestions)}>Confirmar as sugestões</button>}>
                O app leu início e duração dos vídeos. Confira as sugestões abaixo (de preferência as marcadas como dentro da atividade) e confirme. Você pode alterar qualquer uma depois.
              </Notice>
            );
          })()}
          <div className="clip-list" role="list">
            {p.clips.map((c) => (
              <button key={c.id} className="clip-item" aria-pressed={c.id === sel?.id} onClick={() => setSelId(c.id)} role="listitem">
                <span className="row between"><span className="n">{c.name}</span><StatusPill status={statuses.get(c.id)!} /></span>
                <span className="small muted num">
                  {c.confirmed ? `Início ${fmtInstant(c.confirmed.startMs, c.confirmed.timeZone, true)}` : suggestedCandidate(p, c) >= 0 ? `Sugerido: ${fmtInstant(candidateInstant(c.candidates[suggestedCandidate(p, c)], p.timeZone), p.timeZone, true)}` : c.metaStatus === 'failed' ? 'Metadados não lidos: informe o horário' : 'Horário a confirmar'}
                  {c.durationS ? ` · ${fmtDur(c.durationS)}` : ''}
                </span>
              </button>
            ))}
          </div>
          {sel && <ClipTimeEditor key={sel.id + p.timeZone} {...props} clip={sel} />}
        </div>
      </div>

      <div className="footer-bar" style={{ margin: '0 -24px -24px' }}>
        <button className="btn ghost" onClick={() => props.setStep(0)}>Voltar</button>
        <span className="small muted">
          {!p.timeZoneConfirmed ? 'Confirme o fuso.' : p.footageOk !== true ? 'Confirme que os vídeos são originais.' : !props.canNext ? 'Confirme o horário de ao menos um clipe.' : 'Horários confirmados. Clipes pendentes ficam fora da geração.'}
        </span>
        <button className="btn primary" disabled={!props.canNext} onClick={() => props.setStep(2)}>Sincronizar</button>
      </div>
    </>
  );
}

function ClipTimeEditor({ p, updateClip, clip }: StepCtx & { clip: Clip }) {
  const act = p.activity!;
  const tz = p.timeZone;
  const initialIdx = clip.confirmed ? -1 : suggestedCandidate(p, clip);
  const [choice, setChoice] = useState<number>(initialIdx);
  const [manual, setManual] = useState(() => clip.confirmed ? wallToInput(instantToWallClock(clip.confirmed.startMs, tz)) : '');
  const [dur, setDur] = useState(clip.durationS ? clip.durationS.toFixed(3).replace(/\.?0+$/, '') : '');
  const [editing, setEditing] = useState(!clip.confirmed);
  useEffect(() => { if (!clip.confirmed && choice === -1 && initialIdx >= 0) setChoice(initialIdx); }, [initialIdx]); // eslint-disable-line

  const durVal = parseDur(dur);
  const manualWall = parseInputWall(manual);
  const chosenInstant = choice >= 0 && clip.candidates[choice] ? candidateInstant(clip.candidates[choice], tz) : manualWall ? wallClockToInstant(manualWall, tz) : null;

  const overlapOf = (start: number) => {
    if (!durVal) return null;
    const w = activityWindow({ startMs: start, durationS: durVal, deltaS: clip.deltaOverride ?? p.globalDelta });
    if (w.end <= act.periodStart || w.start >= act.periodEnd) return 'fora';
    if (w.start < act.periodStart - 1000 || w.end > act.periodEnd + 1000) return 'parcial';
    return 'dentro';
  };

  const confirm = () => {
    if (chosenInstant === null || !durVal || durVal <= 0) return;
    const cand = choice >= 0 ? clip.candidates[choice] : null;
    updateClip(clip.id, (c) => ({
      ...c,
      confirmed: { startMs: Math.floor(chosenInstant / 1000) * 1000, timeZone: tz, source: cand ? cand.label : 'Informado manualmente', raw: cand ? cand.raw : `${manual} ${tz}` },
      durationS: durVal,
      durationSource: c.durationS && Math.abs(c.durationS - durVal) < 0.001 && c.durationSource === 'contêiner' ? 'contêiner' : 'manual',
      result: undefined, resultKey: undefined,
    }));
    setEditing(false);
  };

  const cov = coverageOf(p, clip);

  return (
    <div className="card stack">
      <div className="row between">
        <div>
          <span className="kind video">Clipe de vídeo</span>
          <h3 style={{ overflowWrap: 'anywhere' }}>{clip.name}</h3>
        </div>
        {clip.meta?.ok && <span className="small muted num">{clip.meta.videoCodec?.toUpperCase()} {clip.meta.width ? `· ${clip.meta.width}×${clip.meta.height}` : ''} {clip.meta.fps ? `· ${clip.meta.fps} qps` : ''}</span>}
      </div>
      {clip.signals.map((s) => <Notice key={s} tone="warn" title="Confira a gravação">{s}</Notice>)}
      {destinationMismatch(clip, p.destination) && <Notice tone="warn" title="Confira o destino">{destinationMismatch(clip, p.destination)}</Notice>}
      {clip.metaStatus === 'reading' && <Notice tone="info" title="Lendo metadados do vídeo…" />}
      {clip.metaStatus === 'failed' && (
        <Notice tone="warn" title="Não foi possível ler início e duração deste arquivo.">
          {clip.ext === 'insv' ? 'Consulte o início, o fuso e a duração no editor Insta360 e informe abaixo.' : 'Informe início e duração abaixo, consultando o editor ou as informações do arquivo.'}
        </Notice>
      )}

      {!editing && clip.confirmed ? (
        <div className="stack-sm">
          <table className="kv num"><tbody>
            <tr><td>Início confirmado</td><td>{fmtInstant(clip.confirmed.startMs, clip.confirmed.timeZone, true)} ({clip.confirmed.timeZone})</td></tr>
            <tr><td>Fim calculado</td><td>{fmtInstant(clip.confirmed.startMs + (clip.durationS ?? 0) * 1000, clip.confirmed.timeZone, true)}</td></tr>
            <tr><td>Duração</td><td>{fmtDur(clip.durationS ?? 0)} ({clip.durationSource})</td></tr>
            <tr><td>Origem</td><td>{clip.confirmed.source}{clip.confirmed.raw ? ` — ${clip.confirmed.raw}` : ''}</td></tr>
          </tbody></table>
          {cov?.status === 'none' && <Notice tone="error" title="Este clipe está fora da atividade.">Confira a data e o horário de início para continuar.</Notice>}
          {cov?.status === 'partial' && <Notice tone="warn" title="Cobertura parcial">Há dados de {fmtDur(cov.coveredFromS)} a {fmtDur(cov.coveredToS)} deste vídeo. Confira na sincronização.</Notice>}
          <div className="row"><button className="btn small" onClick={() => setEditing(true)}>Alterar horário</button></div>
        </div>
      ) : (
        <div className="stack">
          {clip.candidates.length > 0 && (
            <fieldset className="stack-sm" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="small" style={{ fontWeight: 600, marginBottom: 8 }}>Confirme quando este vídeo começou</legend>
              {clip.candidates.map((cand, i) => {
                const inst = candidateInstant(cand, tz);
                const ov = overlapOf(inst);
                return (
                  <label key={i} className={`cand ${choice === i ? 'sel' : ''}`}>
                    <input type="radio" name={`cand-${clip.id}`} checked={choice === i} onChange={() => setChoice(i)} />
                    <span className="stack-sm" style={{ gap: 2 }}>
                      <span className="num" style={{ fontWeight: 600 }}>{fmtInstant(inst, tz, true)}</span>
                      <span className="small">{cand.label}</span>
                      <span className="xs muted">{cand.hint} Valor original: {cand.raw}</span>
                    </span>
                    {ov && <Pill tone={ov === 'dentro' ? 'success' : ov === 'parcial' ? 'warn' : 'error'}>{ov === 'dentro' ? 'Dentro da atividade' : ov === 'parcial' ? 'Parcial' : 'Fora da atividade'}</Pill>}
                  </label>
                );
              })}
              <label className={`cand ${choice === -1 ? 'sel' : ''}`}>
                <input type="radio" name={`cand-${clip.id}`} checked={choice === -1} onChange={() => setChoice(-1)} />
                <span className="small" style={{ fontWeight: 600 }}>Informar outro horário</span>
                <span />
              </label>
            </fieldset>
          )}
          {(choice === -1 || clip.candidates.length === 0) && (
            <label className="field">Início do vídeo ({tz})
              <input type="datetime-local" step={1} value={manual} onChange={(e) => setManual(e.target.value)} />
            </label>
          )}
          <label className="field">Duração do vídeo
            <input type="text" inputMode="decimal" value={dur} onChange={(e) => setDur(e.target.value)} placeholder="mm:ss ou segundos" />
          </label>
          {chosenInstant !== null && durVal && durVal > 0 && <span className="small num">Fim calculado: {fmtInstant(chosenInstant + durVal * 1000, tz, true)}</span>}
          <p className="xs muted">A data de cópia ou modificação do arquivo nunca é usada como início da gravação.</p>
          <div className="row">
            <button className="btn" disabled={chosenInstant === null || !durVal || durVal <= 0} onClick={confirm}>Confirmar horário</button>
            {clip.confirmed && <button className="btn ghost" onClick={() => setEditing(false)}>Cancelar</button>}
          </div>
        </div>
      )}

      {clip.durationNeedsCheck && (
        <div className="stack-sm">
          <Notice tone="info" title="Arquivo INSV: leitura automática ainda não validada.">
            Abra a gravação no app Insta360 ou no Studio e confira se início e duração batem com os valores acima.
          </Notice>
          <label className="check"><input type="checkbox" checked={clip.durationChecked} onChange={(e) => updateClip(clip.id, (c) => ({ ...c, durationChecked: e.target.checked }))} />Conferi início e duração no editor Insta360.</label>
        </div>
      )}
    </div>
  );
}
