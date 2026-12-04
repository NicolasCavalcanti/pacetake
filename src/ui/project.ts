// Estado do projeto e regras de navegação entre etapas, sem React (testável).
import { computeCoverage, type Coverage } from '../core/engine';
import { fmtDateBR, fmtTimeHMS, parseDateBR, parseTimeHMS, zoneLabel, type StartResolution, type WallDate, type WallTime } from '../core/startTime';
import { browserTimeZone, fmtOffset, fmtSpan, instantToWallClock, nearestInstant, parseDur, resolveLocal } from '../core/time';
import type { Activity, DestinationId, FitAnalysisError } from '../core/types';
import { clipStatus, destinationMismatch, isTimed, type Clip, type ClipStatus, type FieldOrigin } from './model';
import { t, tk, tx } from '../i18n';

export const MAX_CLIPS = 10;
/** A jornada em três etapas (RF-09). A conferência reúne o início de cada vídeo e a sincronização. */
export const STEPS = [tk('Adicionar arquivos'), tk('Conferir sincronização'), tk('Baixar e usar')] as const;
export const STEP = { files: 0, check: 1, result: 2 } as const;

export interface Project {
  destination: DestinationId | null;
  activity: Activity | null;
  fitError: FitAnalysisError | null;
  fitLoading: boolean;
  clips: Clip[];
  timeZone: string;
  /** clipe selecionado na conferência */
  focusClipId: string | null;
  globalDelta: number;
  companions: File[];
}

export const emptyProject = (): Project => ({
  destination: null, activity: null, fitError: null, fitLoading: false, clips: [],
  timeZone: browserTimeZone(), focusClipId: null, globalDelta: 0, companions: [],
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
    return { ...c, auto: r, extractedRaw: r.raw, pending: null,
      confirmed: { startMs: r.instant, timeZone: r.timeZone, source: r.source, raw: r.raw, fields: { date: 'auto', time: 'auto', tz: 'auto' }, zoneInferred: r.zoneInferred } };
  }
  return { ...c, auto: r, extractedRaw: r.raw, confirmed: null,
    pending: { date: r.date, time: r.time, needs: r.needs, reason: r.reason, review: r.review, source: r.source, raw: r.raw, alternatives: r.alternatives } };
}

/** A pessoa mudou a data ou o horário lidos do arquivo (ou o fuso deduzido)? Então dá para voltar ao valor lido (RF-02). */
export function canRestore(c: Clip): boolean {
  const a = c.auto, f = c.confirmed?.fields;
  if (!a || !f || c.editing) return false;
  if (a.kind === 'resolved') return f.date === 'manual' || f.time === 'manual' || f.tz === 'manual';
  return !!a.date && !!a.time && (f.date === 'manual' || f.time === 'manual');
}

/** Volta ao valor lido do arquivo. Se só faltava o fuso, o fuso escolhido pela pessoa continua valendo. */
export function restoreExtracted(c: Clip): Clip {
  const a = c.auto;
  if (!a) return c;
  const base: Clip = { ...c, editing: false, result: undefined, resultKey: undefined };
  if (a.kind === 'partial' && a.date && a.time && !a.review && a.needs.every((n) => n === 'tz') && c.confirmed) {
    const loc = resolveLocal({ ...a.date, ...a.time }, c.confirmed.timeZone);
    if (loc.kind === 'ok') {
      return { ...base, pending: null,
        confirmed: { startMs: loc.instant, timeZone: c.confirmed.timeZone, source: a.source, raw: a.raw, fields: { date: 'auto', time: 'auto', tz: 'manual' } } };
    }
  }
  return applyResolution(base, a);
}

/** O ajuste em linguagem simples (RF-04): câmera adiantada ou atrasada em relação ao relógio da atividade. */
export function deltaPhrase(d: number): string {
  if (d === 0) return t('Câmera e relógio da atividade no mesmo horário: nenhum ajuste.');
  const s = (((10 * 3600 + d) % 86400) + 86400) % 86400;
  const ex = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
  return d > 0
    ? t('Câmera {s} adiantada: quando o relógio da atividade marca 10:00:00, o vídeo mostra {ex}.', { s: fmtSpan(d), ex })
    : t('Câmera {s} atrasada: quando o relógio da atividade marca 10:00:00, o vídeo mostra {ex}.', { s: fmtSpan(-d), ex });
}

/** Por que um clipe não tem dados: fora do período da atividade ou num trecho sem medições. */
export const noneText = (cov: Coverage) => cov.noneReason === 'nodata'
  ? t('O clipe cai num trecho da atividade sem medições. Revise o horário ou selecione outra atividade.')
  : t('Este vídeo está fora do período registrado. Revise o horário ou selecione outra atividade.');

/** Horário local inexistente ou repetido no fuso (horário de verão): explica em vez de escolher em silêncio (RF-03). */
export function localTimeIssue(date: WallDate, time: WallTime, tz: string): { kind: 'gap' | 'ambiguous'; text: string; offsets: [number, number] } | null {
  const loc = resolveLocal({ ...date, ...time }, tz);
  const vars = { time: fmtTimeHMS(time), date: fmtDateBR(date), zone: zoneLabel(tz) };
  if (loc.kind === 'gap') {
    return { kind: 'gap', offsets: [loc.offsetBeforeMin, loc.offsetAfterMin],
      text: t('O horário {time} não existe em {zone} no dia {date}: nesse dia o relógio adiantou de {from} para {to} (horário de verão). Confira o horário na câmera.', { ...vars, from: fmtOffset(loc.offsetBeforeMin), to: fmtOffset(loc.offsetAfterMin) }) };
  }
  if (loc.kind === 'ambiguous') {
    return { kind: 'ambiguous', offsets: [loc.offsetEarlierMin, loc.offsetLaterMin],
      text: t('O horário {time} acontece duas vezes em {zone} no dia {date}: nesse dia o relógio atrasou de {from} para {to} (fim do horário de verão). Escolha qual das duas.', { ...vars, from: fmtOffset(loc.offsetEarlierMin), to: fmtOffset(loc.offsetLaterMin) }) };
  }
  return null;
}

/**
 * Ajuste por um acontecimento: os dois horários digitados (hh:mm:ss) caem no dia real de cada um.
 * A câmera, no dia mais próximo do clipe; a atividade, no dia mais próximo do instante da câmera (RF-03).
 */
export function eventDelta(camText: string, actText: string, clip: { startMs: number; durationS: number }, tz: string): { deltaS: number; cam: number; act: number } | null {
  const cam = nearestInstant(camText, tz, { from: clip.startMs, to: clip.startMs + clip.durationS * 1000 });
  if (cam === null) return null;
  const act = nearestInstant(actText, tz, { from: cam, to: cam });
  if (act === null) return null;
  return { deltaS: Math.round((cam - act) / 1000), cam, act };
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
      const withTz = { ...d, tz: d.tz || tz };
      const r = applyDraft(c, withTz);
      if (!r.ok) { rest[c.id] = withTz; return c; } // o que foi digitado continua no formulário para corrigir
      delete rest[c.id];
      return r.clip;
    }
    const q = c.pending!;
    const loc = resolveLocal({ ...q.date!, ...q.time! }, tz);
    // horário inexistente ou repetido nesse fuso: o formulário do clipe pede a escolha, nada é presumido
    if (loc.kind !== 'ok') { rest[c.id] = { ...initialDraft(c), tz }; return c; }
    return { ...c, pending: null, result: undefined, resultKey: undefined,
      confirmed: { startMs: loc.instant, timeZone: tz, source: q.source, raw: q.raw, fields: { date: 'auto', time: 'auto', tz: 'manual' } } };
  });
  return { p: { ...p, clips }, drafts: rest };
}

// --- Rascunho do formulário de horário ----------------------------------------------------
// O que a pessoa digita fica guardado por clipe: não se perde ao trocar de clipe e vale ao continuar.

export type DraftField = 'date' | 'time' | 'tz' | 'duration';
/** occ: qual das duas ocorrências de um horário repetido (fim do horário de verão) */
export interface TimeDraft { sig: string; date: string; time: string; tz: string; dur: string; occ?: 'first' | 'second' }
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
  let occ: TimeDraft['occ'];
  if (c.confirmed && b.date && b.time) {
    const loc = resolveLocal({ ...b.date, ...b.time }, c.confirmed.timeZone);
    if (loc.kind === 'ambiguous') occ = c.confirmed.startMs === loc.earlier ? 'first' : 'second';
  }
  return { sig: editorSig(c), date: b.date ? fmtDateBR(b.date) : '', time: b.time ? fmtTimeHMS(b.time) : '', tz: b.tz,
    dur: c.durationS ? String(Math.round(c.durationS * 1000) / 1000) : '', ...(occ ? { occ } : {}) };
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
  const loc = resolveLocal({ ...date, ...time }, d.tz);
  if (loc.kind === 'gap' || (loc.kind === 'ambiguous' && !d.occ)) return { ok: false, field: 'time', error: localTimeIssue(date, time, d.tz)!.text };
  if (dur === null || !(dur > 0)) return { ok: false, field: 'duration', error: t('Informe uma duração positiva, por exemplo 30:21.') };
  const base = editorBase(c);
  const same = (a?: object, b?: object) => JSON.stringify(a) === JSON.stringify(b);
  const prev = c.confirmed?.fields;
  const fields: { date: FieldOrigin; time: FieldOrigin; tz: FieldOrigin } = {
    date: base.date && same(base.date, date) ? prev?.date ?? 'auto' : 'manual',
    time: base.time && same(base.time, time) ? prev?.time ?? 'auto' : 'manual',
    tz: base.tz && base.tz === d.tz ? prev?.tz ?? 'manual' : 'manual',
  };
  const startMs = loc.kind === 'ok' ? loc.instant : loc.kind === 'ambiguous' ? (d.occ === 'first' ? loc.earlier : loc.later) : NaN;
  return { ok: true, clip: {
    ...c, editing: false, pending: null,
    confirmed: { startMs, timeZone: d.tz, source: c.confirmed?.source ?? c.pending?.source ?? t('Manual'), raw: c.extractedRaw ?? c.pending?.raw, fields,
      ...(fields.tz === 'auto' && c.confirmed?.zoneInferred ? { zoneInferred: true } : {}) },
    durationS: dur, durationSource: c.durationS && Math.abs(c.durationS - dur) < 0.001 ? c.durationSource : 'manual',
    result: undefined, resultKey: undefined,
  } };
}

/**
 * Ao seguir para "Baixar e usar": aplica os horários digitados e válidos e encerra edições sem alteração
 * (o clipe volta ao horário que já tinha). Rascunhos inválidos continuam guardados.
 */
export function applyTypedTimes(p: Project, drafts: Drafts): { p: Project; drafts: Drafts } {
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
// Cada item diz o clipe afetado, a causa em linguagem simples, se impede seguir (prioridade) e a
// ação que resolve (RF-10).

export type NeedAction =
  | { kind: 'dest' } | { kind: 'fit' } | { kind: 'videos' } | { kind: 'zone' }
  | { kind: 'footage-ok'; clipId: string }
  | { kind: 'clip'; clipId: string } | { kind: 'revise'; clipId: string } | { kind: 'partial'; clipId: string };

export interface Need {
  key: string;
  /** clipe(s) afetado(s), quando houver */
  clip?: string;
  /** causa e consequência, em linguagem simples */
  text: string;
  /** prioridade: impede seguir; os demais não impedem */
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

/**
 * Por que um clipe ainda não tem início aplicado, e qual botão resolve (RF-10). Distingue arquivo sem
 * metadados (ou em formato não reconhecido), falta só do fuso, cópia da galeria e origens divergentes.
 */
export function untimedCause(c: Clip, drafts: Drafts = {}): { text: string; label?: string } {
  if (c.metaStatus === 'reading') return { text: t('lendo os metadados…') };
  const d = liveDraft(c, drafts);
  const bad = d ? applyDraft(c, d) : null;
  if (bad && !bad.ok) return { text: t('o horário digitado ainda não vale ({error}).', { error: bad.error.replace(/\.$/, '') }), label: t('Corrigir') };
  if (bad?.ok) return { text: t('horário digitado; vale ao gerar os arquivos.'), label: t('Abrir') };
  if (c.editing) return { text: t('a alteração de horário ainda não foi aplicada.'), label: t('Abrir') };
  const dur = c.durationS ? '' : t(' Falta também a duração.');
  if (!c.confirmed && c.pending?.alternatives) return { text: t('o nome do arquivo e os metadados indicam inícios diferentes.') + dur, label: t('Escolher o início') };
  if (!c.confirmed && c.pending?.review) return { text: t('é uma cópia sem o nome original da câmera (galeria ou outro app), e a data pode ser a da cópia.') + dur, label: t('Conferir o início') };
  if (needsOnlyZone(c)) return { text: t('falta só o fuso: data e horário foram lidos do arquivo.') + dur, label: t('Escolher o fuso') };
  if (!c.confirmed && c.mode === 'file' && c.metaStatus === 'failed') {
    return { text: t('não foi possível ler os metadados deste arquivo ({error}). Informe {what}.', { error: c.meta?.error ? tx(c.meta.error).replace(/\.$/, '') : t('formato não reconhecido'), what: missingWords(c) }), label: t('Informar o início') };
  }
  if (c.confirmed && !c.durationS) return { text: t('falta a duração do vídeo.'), label: t('Informar a duração') };
  return { text: t('falta {what}.', { what: missingWords(c) }), label: t('Informar') };
}

function activityNeed(p: Project, blocking: boolean, later: boolean): Need | null {
  if (p.activity) return null;
  if (p.fitLoading) return { key: 'fit', blocking, text: t('Lendo a atividade FIT. Aguarde alguns segundos.') };
  if (p.fitError) return { key: 'fit', blocking, text: t('A atividade FIT não pôde ser lida. Escolha outro arquivo.'), action: { label: t('Escolher outro FIT'), run: { kind: 'fit' } } };
  return { key: 'fit', blocking, text: later ? t('Atividade FIT ainda não selecionada. Dá para selecionar agora ou na próxima etapa.') : t('Selecione a atividade FIT.'),
    action: { label: t('Selecionar FIT'), run: { kind: 'fit' } } };
}

function destNeed(p: Project, blocking: boolean, later: boolean): Need | null {
  if (p.destination) return null;
  return { key: 'dest', blocking, text: later ? t('Destino ainda não escolhido. Dá para escolher agora ou na próxima etapa.') : t('Escolha onde vai usar os dados (destino).'),
    action: { label: t('Escolher destino'), run: { kind: 'dest' } } };
}

const MAX_LISTED = 4;

function untimedNeeds(q: Project, drafts: Drafts, blocking: boolean, suffix: string): Need[] {
  const out: Need[] = [];
  const untimed = q.clips.filter((c) => !isTimed(c));
  for (const c of untimed.slice(0, MAX_LISTED)) {
    const why = untimedCause(c, drafts);
    // só o fuso: o campo único da conferência resolve este e os outros clipes na mesma situação
    const run: NeedAction = needsOnlyZone(c) && !liveDraft(c, drafts) ? { kind: 'zone' } : { kind: 'clip', clipId: c.id };
    out.push({ key: `clip-${c.id}`, clip: c.name, blocking, text: `${why.text}${suffix}`,
      action: why.label ? { label: why.label, run } : undefined });
  }
  if (untimed.length > MAX_LISTED) out.push({ key: 'clip-more', blocking, text: t('E mais {n} clipe(s) sem horário.', { n: untimed.length - MAX_LISTED }) });
  return out;
}

/** Itens que impedem seguir vêm primeiro (prioridade); a ordem entre eles se mantém. */
const byPriority = (list: Need[]) => [...list.filter((n) => n.blocking), ...list.filter((n) => !n.blocking)];

/**
 * O que falta para entrar na etapa `target` (1 Conferir sincronização, 2 Baixar e usar).
 * A conferência abre com qualquer vídeo: é lá que se informa o que os metadados não trouxeram.
 */
export function needsFor(target: number, p: Project, drafts: Drafts = {}): Need[] {
  if (target <= STEP.files) return [];
  if (target === STEP.check) {
    const out: Need[] = [];
    if (p.clips.length === 0) out.push({ key: 'videos', blocking: true, text: t('Adicione ao menos um vídeo.'), action: { label: t('Adicionar vídeos'), run: { kind: 'videos' } } });
    const dn = destNeed(p, false, true); if (dn) out.push(dn);
    const an = activityNeed(p, false, true); if (an) out.push(an);
    return out;
  }
  // para baixar, vale o projeto com os horários digitados e válidos já aplicados
  const q = applyTypedTimes(p, drafts).p;
  const out: Need[] = [];
  const dn = destNeed(q, true, false); if (dn) out.push(dn);
  const an = activityNeed(q, true, false); if (an) out.push(an);
  if (q.clips.length === 0) out.push({ key: 'videos', blocking: true, text: t('Adicione ao menos um vídeo.'), action: { label: t('Adicionar vídeos'), run: { kind: 'videos' } } });
  const timed = q.clips.filter(isTimed);
  if (out.some((n) => n.blocking) || timed.length === 0) {
    return byPriority([...out, ...untimedNeeds(q, drafts, timed.length === 0, timed.length ? t(' Fica fora da geração por enquanto.') : '')]);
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
      out.push({ key: `partial-${c.id}`, clip: c.name, blocking: none, text: `${gap}.${none ? '' : t(' Fica fora da geração se não autorizar.')}`,
        action: { label: t('Gerar com os dados disponíveis'), run: { kind: 'partial', clipId: c.id } } });
    } else if (s === 'filmagem-a-confirmar') {
      out.push({ key: `footage-${c.id}`, clip: c.name, blocking: none, text: `${t('tem sinais de vídeo editado ou com velocidade alterada.')}${none ? '' : t(' Fica fora da geração se não confirmar.')}`,
        action: { label: t('É o arquivo original'), run: { kind: 'footage-ok', clipId: c.id } } });
    } else if (s === 'sem-correspondencia') {
      const why = coverageOf(q, c)?.noneReason === 'nodata' ? t('cai num trecho da atividade sem medições.') : t('está fora do período da atividade.');
      out.push({ key: `none-${c.id}`, clip: c.name, blocking: none, text: `${why}${none ? '' : t(' Fica fora da geração.')}`,
        action: { label: t('Revisar horário'), run: { kind: 'revise', clipId: c.id } } });
    }
  }
  out.push(...untimedNeeds(q, drafts, false, t(' Fica fora da geração.')));
  // câmera que o editor escolhido talvez não abra: avisa uma vez por mensagem, com os clipes afetados
  const mismatch = new Map<string, string[]>();
  for (const c of q.clips) { const m = destinationMismatch(c, q.destination); if (m) mismatch.set(m, [...(mismatch.get(m) ?? []), c.name]); }
  for (const [m, names] of mismatch) {
    out.push({ key: `dest-${names[0]}`, clip: names.join(', '), blocking: false, text: m, action: { label: t('Trocar destino'), run: { kind: 'dest' } } });
  }
  return byPriority(out);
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
