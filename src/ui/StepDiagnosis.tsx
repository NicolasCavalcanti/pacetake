import { useEffect, useRef, useState } from 'react';
import { DESTINATIONS, destinationById } from '../core/destinations';
import { SPORT_LABEL } from '../core/fit';
import { COMMON_ZONES, fmtDateBR, fmtTimeHMS, parseDateBR, parseTimeHMS, zoneForOffset } from '../core/startTime';
import { INDICATOR_LABEL, type DestinationId } from '../core/types';
import { fmtDur, fmtInstant, fmtOffset, listTimeZones, parseDur, tzOffsetMinutes, wallClockToInstant } from '../core/time';
import { NeedsPanel, Notice, Pill, StatusPill } from './common';
import { TimeHelp } from './TimeHelp';
import { isGalleryPickerName, parseCameraName, wallFromOriginalName } from '../core/naming';
import { destinationMismatch, isTimed, originLabel, type Clip } from './model';
import {
  applyDraft, applyZoneToPending, coverageOf, editorBase, editorSig, initialDraft, isBlocked, liveDraft, needsOnlyZone, pendingText,
  type DraftField, type StepCtx, type TimeDraft,
} from './project';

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
          <h1>Confira os horários.</h1>
          <p className="lead">O início de cada vídeo vem dos metadados. Só pedimos o que não foi possível ler.</p>
        </div>
        <label className="field" style={{ minWidth: 220 }}>Destino
          <select id="dest-select" value={p.destination ?? ''} onChange={(e) => update((x) => ({ ...x, destination: e.target.value as DestinationId }))}>
            <option value="" disabled>Escolha o destino</option>
            {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
        </label>
      </div>

      <div className="grid-side">
        <div className="stack side-info">
          {act ? (
            <div className="card stack-sm" id="sec-activity">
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
                  {act.indicators.map((i) => <Pill key={i.key} tone={dest?.indicators.includes(i.key) ? 'info' : 'neutral'}>{INDICATOR_LABEL[i.key]}</Pill>)}
                </div>
                {dest && <span className="xs muted">Presença no FIT não garante exibição no {dest.label}; a confirmação vem do teste no destino.</span>}
              </div>
              {act.warnings.map((w) => <Notice key={w} tone="warn" title="Atenção">{w}</Notice>)}
              <label className="field" style={{ marginTop: 8 }}>Fuso de exibição dos horários
                <ZoneSelect value={p.timeZone} onChange={(v) => update((x) => ({ ...x, timeZone: v }))} at={act.sessionStart} />
              </label>
              <span className="xs muted">Só muda como os horários aparecem; não altera nenhum instante nem o ajuste.</span>
            </div>
          ) : (
            <div className="card stack-sm" id="sec-activity">
              <span className="kind activity">Atividade FIT</span>
              {p.fitLoading ? <Notice tone="info" title="Lendo a atividade…">Conferindo estrutura, sessão e registros.</Notice> : (
                <>
                  {p.fitError
                    ? <Notice tone="error" title="Não foi possível usar este arquivo.">{p.fitError.message}{p.fitError.detail && <div className="xs muted">Detalhe: {p.fitError.detail}</div>}</Notice>
                    : <p className="small muted">Ainda não selecionada. Você pode informar os horários dos vídeos agora; a atividade é necessária para sincronizar.</p>}
                  <input ref={fitRef} type="file" className="sr-only" tabIndex={-1} aria-hidden="true"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) props.onFit(f); e.target.value = ''; }} />
                  <button className="btn" style={{ justifySelf: 'start' }} onClick={() => fitRef.current?.click()}>Selecionar arquivo FIT</button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="stack side-main">
          <div className="card stack-sm" id="sec-footage">
            <strong>Os vídeos são os originais da câmera?</strong>
            <p className="xs muted">Filmagem original, em velocidade normal. Câmera lenta, timelapse e vídeos editados ou reexportados não são suportados.</p>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn small" aria-pressed={p.footageOk === true} onClick={() => update((x) => ({ ...x, footageOk: true }))}>Sim, originais</button>
              <button className="btn small" aria-pressed={p.footageOk === false} onClick={() => update((x) => ({ ...x, footageOk: false }))}>Não ou não sei</button>
            </div>
            {p.footageOk === false && <Notice tone="error" title="Este fluxo precisa da filmagem original.">Selecione os arquivos copiados direto da câmera. Vídeos editados perdem a referência de horário.</Notice>}
          </div>

          {onlyZone.length > 0 && (
            <div className="notice warn stack-sm" role="status">
              <strong>{onlyZone.length === 1 ? 'Falta só o fuso de 1 clipe.' : `Falta só o fuso de ${onlyZone.length} clipes.`}</strong>
              <span className="small">Data e horário foram lidos dos metadados. Informe em qual fuso a câmera gravou; o restante não precisa ser digitado.</span>
              <div className="row" style={{ alignItems: 'end' }}>
                <label className="field" style={{ flex: 1, minWidth: 220 }}>Fuso da gravação
                  <ZoneSelect value={bulkTz} onChange={setBulkTz} at={refInstant(p, onlyZone[0])} />
                </label>
                <button className="btn" disabled={!bulkTz} onClick={() => {
                  const r = applyZoneToPending(p, bulkTz, props.drafts);
                  update(() => r.p);
                  for (const id of Object.keys(props.drafts)) if (!(id in r.drafts)) props.setDraft(id, null);
                }}>Aplicar</button>
              </div>
              {act && actZone && !bulkTz && (
                <button className="btn small ghost" style={{ justifySelf: 'start' }} onClick={() => setBulkTz(actZone)}>
                  Usar o fuso registrado na atividade ({fmtOffset(act.localOffsetMin!)})
                </button>
              )}
            </div>
          )}
          <div className="clip-list" role="list">
            {p.clips.map((c) => (
              <button key={c.id} className="clip-item" aria-pressed={c.id === sel?.id} onClick={() => update((x) => ({ ...x, focusClipId: c.id }))} role="listitem">
                <span className="row between"><span className="n">{c.name}</span><StatusPill status={statuses.get(c.id)!} /></span>
                <span className="small muted num">
                  {c.confirmed && !c.editing ? `${fmtInstant(c.confirmed.startMs, c.confirmed.timeZone, true)} (${fmtOffset(tzOffsetMinutes(c.confirmed.timeZone, c.confirmed.startMs))})` : c.pending?.date && c.pending.time && !c.editing ? `Lido do arquivo: ${fmtDateBR(c.pending.date)} ${fmtTimeHMS(c.pending.time)} · ${pendingText(c)}` : pendingText(c).replace(/^./, (m) => m.toUpperCase())}
                  {c.durationS ? ` · ${fmtDur(c.durationS)}` : ''}
                </span>
              </button>
            ))}
          </div>
          {sel && <ClipTimeEditor key={editorSig(sel)} {...props} clip={sel} />}
        </div>
      </div>

      <NeedsPanel needs={props.nextNeeds} attempted={props.attempted} target="Sincronização" onAction={props.runAction} />
      <div className="footer-bar" style={{ margin: '0 -24px -24px' }}>
        <button className="btn ghost" onClick={() => props.setStep(0)}>Voltar</button>
        <span className="small muted">{blocked ? 'Resolva os itens acima para sincronizar.' : 'Horários digitados são aplicados ao continuar.'}</span>
        <button className="btn primary" onClick={() => props.go(2)}>Sincronizar</button>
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
  const set = (patch: Partial<TimeDraft>) => setDraft(clip.id, { ...d, ...patch, sig: editorSig(clip) });
  const needs = new Set(editing ? [] : pend?.needs ?? []);
  const [open, setOpen] = useState<Partial<Record<DraftField, boolean>>>({});
  const [err, setErr] = useState<string | null>(null);

  // data, horário e fuso ficam sempre editáveis; só a duração lida aparece como valor com "Alterar"
  const showField = (k: DraftField) => k !== 'duration' || editing || needs.has(k) || !!open[k] || !clip.durationS;
  const review = !editing && !!pend?.review;
  const mark = (k: 'date' | 'time' | 'tz') => (review && k !== 'tz' ? 'confira no app da câmera'
    : needs.has(k) || (k === 'tz' ? !base.tz : k === 'date' ? !base.date : !base.time) ? 'necessário'
    : editing ? '' : 'lido do arquivo');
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

  const endPreview = (() => {
    const dt = parseDateBR(d.date), t = parseTimeHMS(d.time), dur = parseDur(d.dur);
    if (!dt || !t || !d.tz || dur === null || !(dur > 0)) return null;
    const s = wallClockToInstant({ ...dt, ...t }, d.tz);
    return { end: s + dur * 1000, utc: new Date(s).toISOString().replace('.000Z', ' UTC').replace('T', ' ') };
  })();

  return (
    <div className="card stack" id="clip-editor">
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
          <div className="row"><button className="btn small" onClick={() => updateClip(clip.id, (c) => ({ ...c, editing: true }))}>Alterar data ou horário</button></div>
        </div>
      ) : (
        <div className="stack">
          {!editing && pend && (
            <Notice tone="warn" title={pend.review ? 'Confira o início deste vídeo.' : pend.needs.includes('date') ? 'Não conseguimos identificar quando este vídeo começou.' : 'Falta pouco para usar o horário lido.'}>
              {pend.reason}
            </Notice>
          )}
          {editing && <Notice tone="info" title="Alterando data ou horário">O valor lido do arquivo fica guardado. A geração deste clipe fica suspensa até você aplicar ou cancelar.</Notice>}
          {clip.ext === 'insv' && needsInput && <p className="small muted">INSV sem leitura automática: informe o início e a duração exibidos no editor Insta360; você pode gerar o FIT sem reproduzir este arquivo aqui.</p>}
          {fromGallery && (
            <Notice tone="warn" title="Este vídeo veio da galeria, sem o nome original.">
              A galeria do celular troca o nome do vídeo por um número, e a data e a hora do nome se perdem. Copie o nome original no app da câmera e cole abaixo: a data e a hora, com segundos, são preenchidas sozinhas.
            </Notice>
          )}
          {noCameraName && <OriginalNameField onWall={(w) => set({ date: fmtDateBR(w), time: fmtTimeHMS(w) })} />}

          <div className="grid-2" style={{ gap: 12 }}>
            <FieldOrValue label="Dia da gravação (data)" note={mark('date')} show value="" onOpen={() => undefined}>
              <input type="text" inputMode="numeric" value={d.date} onChange={(e) => set({ date: maskDate(e.target.value) })} placeholder="DD/MM/AAAA" aria-label="Dia da gravação, DD/MM/AAAA" />
            </FieldOrValue>
            <FieldOrValue label="Horário de início da gravação" note={mark('time')} show value="" onOpen={() => undefined}>
              <input type="text" inputMode="numeric" value={d.time} onChange={(e) => set({ time: maskTime(e.target.value) })} placeholder="HH:MM:SS (ex.: 11:41:26)" aria-label="Horário de início, HH:MM:SS" />
              {secondsZero && <span className="xs seconds-hint">Segundos em 00? O app Insta360 mostra só hora e minuto. Os segundos estão no nome do arquivo (VID_AAAAMMDD_HHMMSS), e um erro de poucos segundos já faz o app não achar os dados.</span>}
            </FieldOrValue>
            <FieldOrValue label="Fuso da gravação" note={mark('tz')} show value="" onOpen={() => undefined}>
              <ZoneSelect value={d.tz} onChange={(v) => set({ tz: v })} at={at} />
            </FieldOrValue>
            <FieldOrValue label="Duração do vídeo" note={!clip.durationS ? 'necessário' : ''} show={showField('duration')} value={clip.durationS ? fmtDur(clip.durationS) : ''} onOpen={() => setOpen((o) => ({ ...o, duration: true }))}>
              <input type="text" inputMode="decimal" value={d.dur} onChange={(e) => set({ dur: e.target.value })} placeholder="mm:ss ou segundos" />
            </FieldOrValue>
          </div>
          {!d.tz && act && act.localOffsetMin !== undefined && showField('tz') && (
            <button className="btn small ghost" style={{ justifySelf: 'start' }} onClick={() => set({ tz: zoneForOffset(act.localOffsetMin!, act.sessionStart) })}>Usar o fuso registrado na atividade ({fmtOffset(act.localOffsetMin)})</button>
          )}
          {endPreview && <span className="small num">Fim calculado: {fmtInstant(endPreview.end, d.tz, true)} · início em {endPreview.utc}</span>}
          <TimeHelp defaultOpen={!editing && !!pend && (pend.review || pend.needs.includes('date'))} brand={helpBrand} />
          {err && <Notice tone="error" title={err} />}
          <div className="row">
            <button className="btn" onClick={apply}>Aplicar horário</button>
            {editing && <button className="btn ghost" onClick={() => { setDraft(clip.id, null); updateClip(clip.id, (c) => ({ ...c, editing: false })); }}>Cancelar</button>}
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
      <span>Nome original do arquivo <span className="muted" style={{ fontWeight: 400 }}>· opcional, preenche data e hora com segundos</span></span>
      <input type="text" value={v} spellCheck={false} autoComplete="off" placeholder="Ex.: VID_20261128_123047_00_003.insv"
        onChange={(e) => { setV(e.target.value); const r = wallFromOriginalName(e.target.value); if (r) onWall(r.wall); }} />
      {!v.trim() && <span className="xs muted">No app Insta360: abra o vídeo no álbum, toque na engrenagem e em Informações do arquivo. No DJI Mimo: informações do vídeo.</span>}
      {parsed && <span className="xs" style={{ color: 'var(--success)', fontWeight: 600 }}>Lido do nome: {fmtDateBR(parsed.wall)}, {fmtTimeHMS(parsed.wall)}. Confira o fuso abaixo.</span>}
      {v.trim() && !parsed && <span className="xs" style={{ color: 'var(--warn)', fontWeight: 600 }}>Não reconheci este nome. Ele começa com VID_ (Insta360) ou DJI_ (DJI), seguido da data e da hora.</span>}
    </label>
  );
}

function FieldOrValue({ label, show, note, value, onOpen, children }: { label: string; show: boolean; note: string; value: string; onOpen: () => void; children: React.ReactNode }) {
  if (show) {
    const strong = note === 'necessário' || note.startsWith('confira');
    return (
      <label className="field">
        <span>{label}{note && <span style={{ color: strong ? 'var(--warn)' : 'var(--text-2)', fontWeight: strong ? 600 : 400 }}> · {note}</span>}</span>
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
        <button type="button" className="btn small" onClick={onOpen}>Alterar</button>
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
