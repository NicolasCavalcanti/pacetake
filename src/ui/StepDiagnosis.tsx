import { useState } from 'react';
import { applyZoneToPending, coverageOf, needsOnlyZone, type StepCtx } from '../App';
import { destinationById } from '../core/destinations';
import { SPORT_LABEL } from '../core/fit';
import { COMMON_ZONES, fmtDateBR, fmtTimeHMS, parseDateBR, parseTimeHMS, zoneForOffset, type WallDate, type WallTime } from '../core/startTime';
import { INDICATOR_LABEL } from '../core/types';
import { fmtDur, fmtInstant, fmtOffset, instantToWallClock, listTimeZones, parseDur, tzOffsetMinutes, wallClockToInstant } from '../core/time';
import { Notice, Pill, StatusPill } from './common';
import { destinationMismatch, originLabel, type Clip } from './model';

/** Seletor de fuso com nome amigável e deslocamento (RNF08). Sem valor padrão presumido. */
export function ZoneSelect({ value, onChange, at, id, placeholder = 'Escolha o fuso' }: { value: string; onChange: (v: string) => void; at: number; id?: string; placeholder?: string }) {
  const all = listTimeZones();
  const common = new Set(COMMON_ZONES.map((z) => z.id));
  const label = (z: string) => `${COMMON_ZONES.find((c) => c.id === z)?.label ?? z.replace(/_/g, ' ')} (${fmtOffset(tzOffsetMinutes(z, at))})`;
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="" disabled>{placeholder}</option>
      <optgroup label="Mais usados">{COMMON_ZONES.map((z) => <option key={z.id} value={z.id}>{label(z.id)}</option>)}</optgroup>
      <optgroup label="Todos">{all.filter((z) => !common.has(z)).map((z) => <option key={z} value={z}>{label(z)}</option>)}</optgroup>
      {value && !all.includes(value) && !common.has(value) && <option value={value}>{label(value)}</option>}
    </select>
  );
}

export function StepDiagnosis(props: StepCtx & { canNext: boolean }) {
  const { p, update, statuses } = props;
  const act = p.activity!;
  const dest = destinationById(p.destination!);
  const [selId, setSelId] = useState(p.focusClipId ?? p.clips.find((c) => !c.confirmed)?.id ?? p.clips[0]?.id);
  const sel = p.clips.find((c) => c.id === selId) ?? p.clips[0];
  const [bulkTz, setBulkTz] = useState('');
  const onlyZone = p.clips.filter(needsOnlyZone);
  const actZone = act.localOffsetMin !== undefined ? zoneForOffset(act.localOffsetMin, act.sessionStart) : null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Confira os horários.</h1>
          <p className="lead">O início de cada vídeo vem dos metadados. Só pedimos o que não foi possível ler.</p>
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
                {act.indicators.map((i) => <Pill key={i.key} tone={dest.indicators.includes(i.key) ? 'info' : 'neutral'}>{INDICATOR_LABEL[i.key]}</Pill>)}
              </div>
              <span className="xs muted">Presença no FIT não garante exibição no {dest.label}; a confirmação vem do teste no destino.</span>
            </div>
            {act.warnings.map((w) => <Notice key={w} tone="warn" title="Atenção">{w}</Notice>)}
            <label className="field" style={{ marginTop: 8 }}>Fuso de exibição dos horários
              <ZoneSelect value={p.timeZone} onChange={(v) => update((x) => ({ ...x, timeZone: v }))} at={act.sessionStart} />
            </label>
            <span className="xs muted">Só muda como os horários aparecem; não altera nenhum instante nem o ajuste.</span>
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
          {onlyZone.length > 0 && (
            <div className="notice warn stack-sm" role="status">
              <strong>{onlyZone.length === 1 ? 'Falta só o fuso de 1 clipe.' : `Falta só o fuso de ${onlyZone.length} clipes.`}</strong>
              <span className="small">Data e horário foram lidos dos metadados. Informe em qual fuso a câmera gravou; o restante não precisa ser digitado.</span>
              <div className="row" style={{ alignItems: 'end' }}>
                <label className="field" style={{ flex: 1, minWidth: 220 }}>Fuso da gravação
                  <ZoneSelect value={bulkTz} onChange={setBulkTz} at={act.sessionStart} />
                </label>
                <button className="btn" disabled={!bulkTz} onClick={() => update((x) => applyZoneToPending(x, bulkTz))}>Aplicar</button>
              </div>
              {actZone && !bulkTz && (
                <button className="btn small ghost" style={{ justifySelf: 'start' }} onClick={() => setBulkTz(actZone)}>
                  Usar o fuso registrado na atividade ({fmtOffset(act.localOffsetMin!)})
                </button>
              )}
            </div>
          )}
          <div className="clip-list" role="list">
            {p.clips.map((c) => (
              <button key={c.id} className="clip-item" aria-pressed={c.id === sel?.id} onClick={() => setSelId(c.id)} role="listitem">
                <span className="row between"><span className="n">{c.name}</span><StatusPill status={statuses.get(c.id)!} /></span>
                <span className="small muted num">
                  {c.confirmed ? `${fmtInstant(c.confirmed.startMs, c.confirmed.timeZone, true)} (${fmtOffset(tzOffsetMinutes(c.confirmed.timeZone, c.confirmed.startMs))})` : c.pending?.date && c.pending.time ? `Lido: ${fmtDateBR(c.pending.date)} ${fmtTimeHMS(c.pending.time)} · falta ${needsText(c)}` : c.metaStatus === 'reading' ? 'Lendo metadados…' : `Falta ${needsText(c)}`}
                  {c.durationS ? ` · ${fmtDur(c.durationS)}` : ''}
                </span>
              </button>
            ))}
          </div>
          {sel && <ClipTimeEditor key={sel.id + (sel.confirmed?.startMs ?? '') + sel.editing + (sel.pending ? JSON.stringify(sel.pending) : '') + (sel.durationS ?? '')} {...props} clip={sel} />}
        </div>
      </div>

      <div className="footer-bar" style={{ margin: '0 -24px -24px' }}>
        <button className="btn ghost" onClick={() => props.setStep(0)}>Voltar</button>
        <span className="small muted">
          {p.footageOk !== true ? 'Confirme que os vídeos são originais.' : !props.canNext ? 'Resolva o horário de ao menos um clipe.' : p.clips.some((c) => !c.confirmed) ? 'Clipes pendentes ficam fora da geração até ter horário.' : 'Horários prontos.'}
        </span>
        <button className="btn primary" disabled={!props.canNext} onClick={() => props.setStep(2)}>Sincronizar</button>
      </div>
    </>
  );
}

function needsText(c: Clip): string {
  const n = c.pending?.needs ?? [];
  const words = n.map((k) => ({ date: 'data', time: 'horário', tz: 'fuso', duration: 'duração' })[k]);
  return words.length ? words.join(', ') : 'horário';
}

/** Formulário condicional (seção 4.3): mostra o que foi lido e pede só o que falta; "Editar horário" preserva o extraído. */
export function ClipTimeEditor({ p, updateClip, clip }: StepCtx & { clip: Clip }) {
  const act = p.activity!;
  const editing = clip.editing;
  const pend = clip.pending;
  const base = (() => {
    if (clip.confirmed) {
      const w = instantToWallClock(clip.confirmed.startMs, clip.confirmed.timeZone);
      return { date: { y: w.y, mo: w.mo, d: w.d } as WallDate | undefined, time: { h: w.h, mi: w.mi, s: w.s } as WallTime | undefined, tz: clip.confirmed.timeZone };
    }
    return { date: pend?.date, time: pend?.time, tz: '' };
  })();
  const needs = new Set(editing ? [] : pend?.needs ?? []);
  const [dateTxt, setDateTxt] = useState(base.date ? fmtDateBR(base.date) : '');
  const [timeTxt, setTimeTxt] = useState(base.time ? fmtTimeHMS(base.time) : '');
  const [tz, setTz] = useState(base.tz);
  const [durTxt, setDurTxt] = useState(clip.durationS ? String(Math.round(clip.durationS * 1000) / 1000) : '');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState<string | null>(null);

  const showField = (k: 'date' | 'time' | 'tz' | 'duration') => editing || needs.has(k) || !!open[k]
    || (k === 'tz' && !base.tz) || (k === 'date' && !base.date) || (k === 'time' && !base.time) || (k === 'duration' && !clip.durationS);
  const cov = coverageOf(p, clip);
  const needsInput = !clip.confirmed || !clip.durationS;

  const apply = () => {
    const d = parseDateBR(dateTxt);
    const t = parseTimeHMS(timeTxt);
    const dur = parseDur(durTxt);
    if (!d) return setErr('Informe uma data válida no formato DD/MM/AAAA.');
    if (!t) return setErr('Informe o horário com segundos, no formato HH:MM:SS (24 h). Ex.: 11:41:26.');
    if (!tz) return setErr('Escolha o fuso em que a câmera gravou.');
    if (dur === null || !(dur > 0)) return setErr('Informe uma duração positiva, por exemplo 30:21.');
    setErr(null);
    const startMs = wallClockToInstant({ ...d, ...t }, tz);
    const same = (a?: object, b?: object) => JSON.stringify(a) === JSON.stringify(b);
    const prev = clip.confirmed?.fields;
    const fields = {
      date: (base.date && same(base.date, d) ? prev?.date ?? 'auto' : 'manual') as 'auto' | 'manual',
      time: (base.time && same(base.time, t) ? prev?.time ?? 'auto' : 'manual') as 'auto' | 'manual',
      tz: (base.tz && base.tz === tz ? prev?.tz ?? 'manual' : 'manual') as 'auto' | 'manual',
    };
    updateClip(clip.id, (c) => ({
      ...c, editing: false, pending: null,
      confirmed: { startMs, timeZone: tz, source: c.confirmed?.source ?? pend?.source ?? 'Manual', raw: c.extractedRaw ?? pend?.raw, fields },
      durationS: dur, durationSource: c.durationS && Math.abs(c.durationS - dur) < 0.001 ? c.durationSource : 'manual',
      result: undefined, resultKey: undefined,
    }));
  };

  const endPreview = (() => {
    const d = parseDateBR(dateTxt), t = parseTimeHMS(timeTxt), dur = parseDur(durTxt);
    if (!d || !t || !tz || dur === null || !(dur > 0)) return null;
    const s = wallClockToInstant({ ...d, ...t }, tz);
    return { end: s + dur * 1000, utc: new Date(s).toISOString().replace('.000Z', ' UTC').replace('T', ' ') };
  })();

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

      {clip.confirmed && !editing && clip.durationS ? (
        <div className="stack-sm">
          <Notice tone="info" title={originLabel(clip.confirmed)}>
            <span className="num">{fmtInstant(clip.confirmed.startMs, clip.confirmed.timeZone, true)} · {COMMON_ZONES.find((z) => z.id === clip.confirmed!.timeZone)?.label ?? clip.confirmed.timeZone} ({fmtOffset(tzOffsetMinutes(clip.confirmed.timeZone, clip.confirmed.startMs))})</span>
          </Notice>
          <table className="kv num"><tbody>
            <tr><td>Fim calculado</td><td>{fmtInstant(clip.confirmed.startMs + clip.durationS * 1000, clip.confirmed.timeZone, true)}</td></tr>
            <tr><td>Duração</td><td>{fmtDur(clip.durationS)} ({clip.durationSource})</td></tr>
            {clip.extractedRaw && <tr><td>Valor lido</td><td>{clip.extractedRaw}</td></tr>}
          </tbody></table>
          {cov?.status === 'none' && <Notice tone="error" title="Este clipe está fora da atividade.">Este vídeo está fora do período registrado. Revise o horário ou selecione outra atividade.</Notice>}
          {cov?.status === 'partial' && <Notice tone="warn" title="Cobertura parcial">Há dados de {fmtDur(cov.coveredFromS)} a {fmtDur(cov.coveredToS)} deste vídeo. Confira na sincronização.</Notice>}
          <div className="row"><button className="btn small" onClick={() => updateClip(clip.id, (c) => ({ ...c, editing: true }))}>Editar horário</button></div>
        </div>
      ) : (
        <div className="stack">
          {!editing && pend && (
            <Notice tone="warn" title={pend.review ? 'Confira o início deste vídeo.' : pend.needs.includes('date') ? 'Não conseguimos identificar quando este vídeo começou.' : 'Falta pouco para usar o horário lido.'}>
              {pend.reason}
            </Notice>
          )}
          {editing && <Notice tone="info" title="Editando o horário">O valor lido dos metadados fica guardado. A geração deste clipe fica suspensa até você aplicar ou cancelar.</Notice>}
          {clip.ext === 'insv' && needsInput && <p className="small muted">INSV sem leitura automática: informe o início e a duração exibidos no editor Insta360; você pode gerar o FIT sem reproduzir este arquivo aqui.</p>}

          <div className="grid-2" style={{ gap: 12 }}>
            <FieldOrValue label="Data original do vídeo" show={showField('date')} required={needs.has('date')} value={base.date ? fmtDateBR(base.date) : ''} onOpen={() => setOpen((o) => ({ ...o, date: true }))}>
              <input type="text" inputMode="numeric" value={dateTxt} onChange={(e) => setDateTxt(maskDate(e.target.value))} placeholder="DD/MM/AAAA" />
            </FieldOrValue>
            <FieldOrValue label="Horário original de início do vídeo" show={showField('time')} required={needs.has('time')} value={base.time ? fmtTimeHMS(base.time) : ''} onOpen={() => setOpen((o) => ({ ...o, time: true }))}>
              <input type="text" inputMode="numeric" value={timeTxt} onChange={(e) => setTimeTxt(maskTime(e.target.value))} placeholder="HH:MM:SS (ex.: 11:41:26)" />
            </FieldOrValue>
            <FieldOrValue label="Fuso da gravação" show={showField('tz')} required={needs.has('tz')} value={base.tz} onOpen={() => setOpen((o) => ({ ...o, tz: true }))}>
              <ZoneSelect value={tz} onChange={setTz} at={act.sessionStart} />
            </FieldOrValue>
            <FieldOrValue label="Duração do vídeo" show={showField('duration')} required={!clip.durationS} value={clip.durationS ? fmtDur(clip.durationS) : ''} onOpen={() => setOpen((o) => ({ ...o, duration: true }))}>
              <input type="text" inputMode="decimal" value={durTxt} onChange={(e) => setDurTxt(e.target.value)} placeholder="mm:ss ou segundos" />
            </FieldOrValue>
          </div>
          {!tz && act.localOffsetMin !== undefined && showField('tz') && (
            <button className="btn small ghost" style={{ justifySelf: 'start' }} onClick={() => setTz(zoneForOffset(act.localOffsetMin!, act.sessionStart))}>Usar o fuso registrado na atividade ({fmtOffset(act.localOffsetMin)})</button>
          )}
          {endPreview && <span className="small num">Fim calculado: {fmtInstant(endPreview.end, tz, true)} · início em {endPreview.utc}</span>}
          <p className="xs muted">Consulte a data e o horário de início nas informações do vídeo original, na câmera ou no editor. Não use a data de cópia ou exportação. Não é necessário enviar um print.</p>
          {err && <Notice tone="error" title={err} />}
          <div className="row">
            <button className="btn" onClick={apply}>Aplicar horário</button>
            {editing && <button className="btn ghost" onClick={() => updateClip(clip.id, (c) => ({ ...c, editing: false }))}>Cancelar</button>}
          </div>
        </div>
      )}
    </div>
  );
}

function FieldOrValue({ label, show, required, value, onOpen, children }: { label: string; show: boolean; required: boolean; value: string; onOpen: () => void; children: React.ReactNode }) {
  if (show) {
    return (
      <label className="field">
        <span>{label}{required && <span style={{ color: 'var(--warn)', fontWeight: 600 }}> · necessário</span>}</span>
        {children}
      </label>
    );
  }
  return (
    <div className="field">
      <span>{label}</span>
      <div className="row" style={{ minHeight: 44 }}>
        <span className="num" style={{ fontWeight: 600 }}>{value}</span>
        <Pill tone="neutral">lido</Pill>
        <button type="button" className="btn small ghost" onClick={onOpen}>Alterar</button>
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
