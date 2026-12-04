// Estado do projeto e regras de navegação entre etapas, sem React (testável).
import { computeCoverage, type Coverage } from '../core/engine';
import { fmtDateBR, fmtTimeHMS, parseDateBR, parseTimeHMS, type StartResolution, type WallDate, type WallTime } from '../core/startTime';
import { browserTimeZone, fmtSpan, instantToWallClock, parseDur, wallClockToInstant } from '../core/time';
import type { Activity, DestinationId, FitAnalysisError } from '../core/types';
import { clipStatus, isTimed, type Clip, type ClipStatus, type FieldOrigin } from './model';
import { t, tk } from '../i18n';

export const MAX_CLIPS = 10;
export const STEPS = [tk('Arquivos'), tk('Diagnóstico'), tk('Sincronização'), tk('Resultado')] as const;

export interface Project {
  destination: DestinationId | null;
  activity: Activity | null;
  fitError: FitAnalysisError | null;
  fitLoading: boolean;
  clips: Clip[];
  timeZone: string;
  /** clipe selecionado no diagnóstico e na sincronização */
  focusClipId: string | null;
  globalDelta: number;
  footageOk: boolean | null;
  companions: File[];
}

export const emptyProject = (): Project => ({
  destination: null, activity: null, fitError: null, fitLoading: false, clips: [],
  timeZone: browserTimeZone(), focusClipId: null, globalDelta: 0, footageOk: null, companions: [],
});

export const effectiveDelta = (p: Project, c: Clip) => c.deltaOverride ?? p.globalDelta;

export function resultKey(p: Project, c: Clip): string | null {
  if (!p.activity || !p.destination || !c.confirmed || !c.durationS || c.editing) return null;
  return [p.activity.sha256, p.destination, c.confirmed.startMs, c.durationS, effectiveDelta(p, c), c.confirmed.timeZone, c.allowPartial].join('|');
}

export function coverageOf(p: Project, c: Clip): Coverage | null {
  if (!p.activity || !isTimed(c)) return null;
  return computeCoverage(p.activity, { startMs: c.confirmed!.startMs, durationS: c.durationS!, deltaS: effectiveDelta(p, c) });
}

export const statusOf = (p: Project, c: Clip): ClipStatus => clipStatus(c, coverageOf(p, c), false, resultKey(p, c));

/** Aplica uma resolução de início ao clipe: automática quando inequívoca; senão fica pendente com o que foi lido. */
export function applyResolution(c: Clip, r: StartResolution): Clip {
  if (r.kind === 'resolved') {
    return { ...c, extractedRaw: r.raw, pending: null,
      confirmed: { startMs: r.instant, timeZone: r.timeZone, source: r.source, raw: r.raw, fields: { date: 'auto', time: 'auto', tz: 'auto' } } };
  }
  return { ...c, extractedRaw: r.raw, confirmed: null,
    pending: { date: r.date, time: r.time, needs: r.needs, reason: r.reason, review: r.review, source: r.source, raw: r.raw } };
}

export const needsOnlyZone = (c: Clip) => !c.confirmed && !!c.pending && !c.pending.review && !!c.pending.date && !!c.pending.time && c.pending.needs.every((n) => n === 'tz');

/**
 * Completa o fuso dos clipes que só aguardam essa informação (CA27).
 * Se a pessoa já trocou a data ou o horário de um desses clipes, vale o que ela digitou.
 */
export function applyZoneToPending(p: Project, tz: string, drafts: Drafts = {}): { p: Project; drafts: Drafts } {
  const rest: Drafts = { ...drafts };
  const clips = p.clips.map((c): Clip => {
    if (!needsOnlyZone(c)) return c;
    const d = liveDraft(c, drafts);
    if (d) {
      const r = applyDraft(c, { ...d, tz: d.tz || tz });
      if (!r.ok) return c; // o que foi digitado continua no formulário para corrigir
      delete rest[c.id];
      return r.clip;
    }
    const q = c.pending!;
    const startMs = wallClockToInstant({ ...q.date!, ...q.time! }, tz);
    return { ...c, pending: null, result: undefined, resultKey: undefined,
      confirmed: { startMs, timeZone: tz, source: q.source, raw: q.raw, fields: { date: 'auto', time: 'auto', tz: 'manual' } } };
  });
  return { p: { ...p, clips }, drafts: rest };
}

// --- Rascunho do formulário de horário ----------------------------------------------------
// O que a pessoa digita fica guardado por clipe: não se perde ao trocar de clipe e vale ao continuar.

export type DraftField = 'date' | 'time' | 'tz' | 'duration';
export interface TimeDraft { sig: string; date: string; time: string; tz: string; dur: string }
export type Drafts = Record<string, TimeDraft>;

/** Muda quando o clipe muda por fora do formulário; um rascunho com assinatura antiga é descartado. */
export const editorSig = (c: Clip) =>
  [c.id, c.confirmed?.startMs ?? '', c.confirmed?.timeZone ?? '', c.editing, c.pending ? JSON.stringify(c.pending) : '', c.durationS ?? ''].join('|');

export function editorBase(c: Clip): { date?: WallDate; time?: WallTime; tz: string } {
  if (c.confirmed) {
    const w = instantToWallClock(c.confirmed.startMs, c.confirmed.timeZone);
    return { date: { y: w.y, mo: w.mo, d: w.d }, time: { h: w.h, mi: w.mi, s: w.s }, tz: c.confirmed.timeZone };
  }
  return { date: c.pending?.date, time: c.pending?.time, tz: '' };
}

export function initialDraft(c: Clip): TimeDraft {
  const b = editorBase(c);
  return { sig: editorSig(c), date: b.date ? fmtDateBR(b.date) : '', time: b.time ? fmtTimeHMS(b.time) : '', tz: b.tz,
    dur: c.durationS ? String(Math.round(c.durationS * 1000) / 1000) : '' };
}

export const liveDraft = (c: Clip, drafts: Drafts): TimeDraft | null => {
  const d = drafts[c.id];
  return d && d.sig === editorSig(c) ? d : null;
};

export type DraftResult = { ok: true; clip: Clip } | { ok: false; field: DraftField; error: string };

/** Valida o formulário e devolve o clipe com o início aplicado (C), sem tocar no ajuste (Δ). */
export function applyDraft(c: Clip, d: TimeDraft): DraftResult {
  const date = parseDateBR(d.date), time = parseTimeHMS(d.time), dur = parseDur(d.dur);
  if (!date) return { ok: false, field: 'date', error: t('Informe uma data válida no formato DD/MM/AAAA.') };
  if (!time) return { ok: false, field: 'time', error: t('Informe o horário com segundos, no formato HH:MM:SS (24 h). Ex.: 11:41:26.') };
  if (!d.tz) return { ok: false, field: 'tz', error: t('Escolha o fuso em que a câmera gravou.') };
  if (dur === null || !(dur > 0)) return { ok: false, field: 'duration', error: t('Informe uma duração positiva, por exemplo 30:21.') };
  const base = editorBase(c);
  const same = (a?: object, b?: object) => JSON.stringify(a) === JSON.stringify(b);
  const prev = c.confirmed?.fields;
  const fields: { date: FieldOrigin; time: FieldOrigin; tz: FieldOrigin } = {
    date: base.date && same(base.date, date) ? prev?.date ?? 'auto' : 'manual',
    time: base.time && same(base.time, time) ? prev?.time ?? 'auto' : 'manual',
    tz: base.tz && base.tz === d.tz ? prev?.tz ?? 'manual' : 'manual',
  };
  const startMs = wallClockToInstant({ ...date, ...time }, d.tz);
  return { ok: true, clip: {
    ...c, editing: false, pending: null,
    confirmed: { startMs, timeZone: d.tz, source: c.confirmed?.source ?? c.pending?.source ?? t('Manual'), raw: c.extractedRaw ?? c.pending?.raw, fields },
    durationS: dur, durationSource: c.durationS && Math.abs(c.durationS - dur) < 0.001 ? c.durationSource : 'manual',
    result: undefined, resultKey: undefined,
  } };
}

/**
 * Ao sair do diagnóstico: aplica os horários digitados e válidos e encerra edições sem alteração
 * (o clipe volta ao horário que já tinha). Rascunhos inválidos continuam guardados.
 */
export function leaveDiagnosis(p: Project, drafts: Drafts): { p: Project; drafts: Drafts } {
  let changed = false;
  const rest: Drafts = {};
  const clips = p.clips.map((c) => {
    const d = liveDraft(c, drafts);
    if (d) {
      const r = applyDraft(c, d);
      if (r.ok) { changed = true; return r.clip; }
      rest[c.id] = d;
      return c;
    }
    if (c.editing) { changed = true; return { ...c, editing: false }; }
    return c;
  });
  return { p: changed ? { ...p, clips } : p, drafts: rest };
}

// --- O que falta para cada etapa ---------------------------------------------------------

export type NeedAction =
  | { kind: 'dest' } | { kind: 'fit' } | { kind: 'videos' }
  | { kind: 'footage-yes' } | { kind: 'footage-review' }
  | { kind: 'clip'; clipId: string } | { kind: 'revise'; clipId: string } | { kind: 'partial'; clipId: string };

export interface Need {
  key: string;
  text: string;
  /** impede avançar; os demais só informam */
  blocking: boolean;
  action?: { label: string; run: NeedAction };
}

const FIELD_WORD: Record<DraftField, string> = { date: tk('data'), time: tk('horário'), tz: tk('fuso'), duration: tk('duração') };
/** Lista em palavras: "data, horário e fuso". */
const joinWords = (w: string[]) => (w.length <= 1 ? w.join('') : `${w.slice(0, -1).join(', ')}${t(' e ')}${w[w.length - 1]}`);

/** O que falta para o início do clipe, em palavras ("data, horário e fuso"). */
export function missingWords(c: Clip): string {
  const n = (c.pending?.needs ?? []).filter((k, i, a) => a.indexOf(k) === i);
  if (!c.confirmed && !n.length) n.push('date', 'time', 'tz');
  if (!c.durationS && !n.includes('duration')) n.push('duration');
  return joinWords(n.map((k) => t(FIELD_WORD[k])));
}

/** Situação curta de um clipe ainda sem início aplicado. */
export function pendingText(c: Clip): string {
  if (c.metaStatus === 'reading') return t('lendo os metadados…');
  if (c.editing) return t('edição de horário em andamento');
  if (!c.confirmed && c.pending?.review) return c.durationS ? t('confira a data e o horário no app da câmera') : t('confira a data e o horário no app da câmera e informe a duração');
  return t('falta {what}', { what: missingWords(c) });
}

function activityNeed(p: Project, blocking: boolean, later: boolean): Need | null {
  if (p.activity) return null;
  if (p.fitLoading) return { key: 'fit', blocking, text: t('Lendo a atividade FIT. Aguarde alguns segundos.') };
  if (p.fitError) return { key: 'fit', blocking, text: t('A atividade FIT não pôde ser lida. Escolha outro arquivo.'), action: { label: t('Escolher outro FIT'), run: { kind: 'fit' } } };
  return { key: 'fit', blocking, text: later ? t('Atividade FIT ainda não selecionada. Dá para selecionar agora ou no diagnóstico.') : t('Selecione a atividade FIT.'),
    action: { label: t('Selecionar FIT'), run: { kind: 'fit' } } };
}

function destNeed(p: Project, blocking: boolean, later: boolean): Need | null {
  if (p.destination) return null;
  return { key: 'dest', blocking, text: later ? t('Destino ainda não escolhido. Dá para escolher agora ou no diagnóstico.') : t('Escolha onde vai usar os dados (destino).'),
    action: { label: t('Escolher destino'), run: { kind: 'dest' } } };
}

const MAX_LISTED = 4;

function untimedNeeds(q: Project, drafts: Drafts, blocking: boolean, suffix: string): Need[] {
  const out: Need[] = [];
  const untimed = q.clips.filter((c) => !isTimed(c));
  for (const c of untimed.slice(0, MAX_LISTED)) {
    const d = liveDraft(c, drafts);
    const bad = d ? applyDraft(c, d) : null;
    const what = bad && !bad.ok ? t('o horário digitado ainda não vale ({error}).', { error: bad.error.replace(/\.$/, '') }) : `${pendingText(c)}.`;
    out.push({ key: `clip-${c.id}`, blocking, text: `${c.name}: ${what}${suffix}`,
      action: c.metaStatus === 'reading' ? undefined : { label: t('Informar'), run: { kind: 'clip', clipId: c.id } } });
  }
  if (untimed.length > MAX_LISTED) out.push({ key: 'clip-more', blocking, text: t('E mais {n} clipe(s) sem horário.', { n: untimed.length - MAX_LISTED }) });
  return out;
}

/**
 * O que falta para entrar na etapa `target` (1 Diagnóstico, 2 Sincronização, 3 Resultado).
 * O diagnóstico abre com qualquer vídeo: é lá que se informa o que os metadados não trouxeram.
 */
export function needsFor(target: number, p: Project, drafts: Drafts = {}): Need[] {
  if (target <= 0) return [];
  if (target === 1) {
    const out: Need[] = [];
    if (p.clips.length === 0) out.push({ key: 'videos', blocking: true, text: t('Adicione ao menos um vídeo.'), action: { label: t('Adicionar vídeos'), run: { kind: 'videos' } } });
    const dn = destNeed(p, false, true); if (dn) out.push(dn);
    const an = activityNeed(p, false, true); if (an) out.push(an);
    return out;
  }
  // a partir da sincronização, vale o projeto como fica ao sair do diagnóstico
  const q = leaveDiagnosis(p, drafts).p;
  const out: Need[] = [];
  const dn = destNeed(q, true, false); if (dn) out.push(dn);
  const an = activityNeed(q, true, false); if (an) out.push(an);
  if (q.clips.length === 0) out.push({ key: 'videos', blocking: true, text: t('Adicione ao menos um vídeo.'), action: { label: t('Adicionar vídeos'), run: { kind: 'videos' } } });
  if (q.footageOk === null) out.push({ key: 'footage', blocking: true, text: t('Confirme que os vídeos são os originais da câmera.'), action: { label: t('Sim, originais'), run: { kind: 'footage-yes' } } });
  if (q.footageOk === false) out.push({ key: 'footage', blocking: true, text: t('Este fluxo precisa da filmagem original da câmera.'), action: { label: t('Rever resposta'), run: { kind: 'footage-review' } } });
  const timed = q.clips.filter(isTimed);
  if (target === 2) {
    out.push(...untimedNeeds(q, drafts, timed.length === 0, timed.length ? t(' Fica fora da geração por enquanto.') : ''));
    return out;
  }
  if (out.some((n) => n.blocking) || timed.length === 0) {
    return [...out, ...untimedNeeds(q, drafts, timed.length === 0, timed.length ? t(' Fica fora da geração por enquanto.') : '')];
  }
  const st = new Map(q.clips.map((c) => [c.id, statusOf(q, c)]));
  const ready = timed.filter((c) => st.get(c.id) === 'pronto' || st.get(c.id) === 'gerado');
  const none = ready.length === 0;
  for (const c of timed) {
    const s = st.get(c.id);
    if (s === 'cobertura-parcial') {
      const cov = coverageOf(q, c)!;
      const gap = cov.leadMissingS > 0 && cov.trailMissingS > 0 ? t('o início e o fim estão sem dados')
        : cov.leadMissingS > 0 ? t('os primeiros {span} estão sem dados', { span: fmtSpan(cov.leadMissingS) }) : t('os últimos {span} estão sem dados', { span: fmtSpan(cov.trailMissingS) });
      out.push({ key: `partial-${c.id}`, blocking: none, text: `${c.name}: ${gap}.${none ? '' : t(' Fica fora da geração se não autorizar.')}`,
        action: { label: t('Gerar com os dados disponíveis'), run: { kind: 'partial', clipId: c.id } } });
    } else if (s === 'sem-correspondencia') {
      out.push({ key: `none-${c.id}`, blocking: none, text: `${c.name}: ${t('está fora do período da atividade.')}${none ? '' : t(' Fica fora da geração.')}`,
        action: { label: t('Revisar horário'), run: { kind: 'revise', clipId: c.id } } });
    }
  }
  out.push(...untimedNeeds(q, drafts, false, t(' Fica fora da geração.')));
  return out;
}

export const isBlocked = (needs: Need[]) => needs.some((n) => n.blocking);

/** Etapa mais avançada que se pode abrir a partir de `from`, sem passar de `target`. */
export function reachableStep(from: number, target: number, p: Project, drafts: Drafts = {}): number {
  let reach = from;
  for (let s = from + 1; s <= target; s++) {
    if (isBlocked(needsFor(s, p, drafts))) break;
    reach = s;
  }
  return reach;
}

/** O que cada etapa recebe do App. */
export type StepCtx = {
  p: Project;
  update: (fn: (p: Project) => Project) => void;
  updateClip: (id: string, fn: (c: Clip) => Clip) => void;
  statuses: Map<string, ClipStatus>;
  coverages: Map<string, Coverage | null>;
  /** voltar a uma etapa anterior */
  setStep: (n: number) => void;
  /** tentar avançar: abre a etapa ou mostra o que falta */
  go: (target: number) => void;
  runAction: (a: NeedAction) => void;
  /** o que falta para a próxima etapa */
  nextNeeds: Need[];
  attempted: boolean;
  drafts: Drafts;
  setDraft: (id: string, d: TimeDraft | null) => void;
  notice: string | null;
  setNotice: (s: string | null) => void;
};
