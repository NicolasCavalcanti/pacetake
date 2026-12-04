// Utilitários de tempo. Todos os instantes internos são epoch ms em UTC.

export const pad2 = (n: number) => String(Math.trunc(Math.abs(n))).padStart(2, '0');

/** Deslocamento (minutos) do fuso IANA em relação a UTC no instante dado. */
export function tzOffsetMinutes(timeZone: string, instantMs: number): number {
  if (timeZone === 'UTC') return 0;
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const parts: Record<string, string> = {};
  for (const p of dtf.formatToParts(new Date(instantMs))) parts[p.type] = p.value;
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  const base = Math.floor(instantMs / 1000) * 1000;
  return Math.round((asUtc - base) / 60000);
}

export interface WallClock { y: number; mo: number; d: number; h: number; mi: number; s: number }

/**
 * Resultado de converter um horário local num fuso (RF-03):
 * 'ok' (um único instante), 'gap' (o horário não existe: o relógio adiantou nesse dia)
 * ou 'ambiguous' (o horário acontece duas vezes: o relógio atrasou nesse dia).
 */
export type LocalTime =
  | { kind: 'ok'; instant: number; offsetMin: number }
  | { kind: 'gap'; offsetBeforeMin: number; offsetAfterMin: number }
  | { kind: 'ambiguous'; earlier: number; later: number; offsetEarlierMin: number; offsetLaterMin: number };

export function resolveLocal(w: WallClock, timeZone: string): LocalTime {
  const naive = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);
  const offsets = [-1, 0, 1].map((k) => tzOffsetMinutes(timeZone, naive + k * 86400000));
  const instants = [...new Set(offsets.map((o) => naive - o * 60000))]
    .filter((i) => tzOffsetMinutes(timeZone, i) * 60000 === naive - i)
    .sort((a, b) => a - b);
  const off = (i: number) => (naive - i) / 60000;
  if (instants.length === 1) return { kind: 'ok', instant: instants[0], offsetMin: off(instants[0]) };
  if (instants.length > 1) {
    const a = instants[0], b = instants[instants.length - 1];
    return { kind: 'ambiguous', earlier: a, later: b, offsetEarlierMin: off(a), offsetLaterMin: off(b) };
  }
  return { kind: 'gap', offsetBeforeMin: offsets[0], offsetAfterMin: offsets[2] };
}

/** Instantes possíveis de um horário local: nenhum (não existe), um, ou dois (repetido). */
export function localInstants(w: WallClock, timeZone: string): number[] {
  const r = resolveLocal(w, timeZone);
  return r.kind === 'ok' ? [r.instant] : r.kind === 'ambiguous' ? [r.earlier, r.later] : [];
}

/** Soma dias a uma data de parede, respeitando a virada de mês e de ano. */
export function addDays(w: { y: number; mo: number; d: number }, n: number): { y: number; mo: number; d: number } {
  const dt = new Date(Date.UTC(w.y, w.mo - 1, w.d + n));
  return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

/**
 * Horário "hh:mm:ss" digitado → instante no fuso, no dia (anterior, o mesmo ou o seguinte) mais próximo
 * do intervalo de referência. Assim um acontecimento depois da meia-noite cai no dia certo (RF-03).
 */
export function nearestInstant(text: string, timeZone: string, ref: { from: number; to: number }): number | null {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(text.trim());
  if (!m) return null;
  const h = +m[1], mi = +m[2], s = +(m[3] ?? 0);
  if (h > 23 || mi > 59 || s > 59) return null;
  const mid = (ref.from + ref.to) / 2;
  const day = instantToWallClock(mid, timeZone);
  const dist = (i: number) => (i < ref.from ? ref.from - i : i > ref.to ? i - ref.to : 0);
  let best: number | null = null;
  for (const k of [-1, 0, 1]) {
    for (const i of localInstants({ ...addDays(day, k), h, mi, s }, timeZone)) {
      if (best === null || dist(i) < dist(best) || (dist(i) === dist(best) && Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    }
  }
  return best;
}

/** Converte um horário de parede (data/hora local) num fuso para o instante UTC.
 *  Em horário inexistente ou repetido (horário de verão), use resolveLocal para não escolher em silêncio. */
export function wallClockToInstant(w: WallClock, timeZone: string): number {
  const naive = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);
  let off = tzOffsetMinutes(timeZone, naive);
  let inst = naive - off * 60000;
  const off2 = tzOffsetMinutes(timeZone, inst);
  if (off2 !== off) { off = off2; inst = naive - off * 60000; }
  return inst;
}

export function instantToWallClock(instantMs: number, timeZone: string): WallClock {
  const local = instantMs + tzOffsetMinutes(timeZone, instantMs) * 60000;
  const d = new Date(local);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() };
}

/** Wall clock lido "ingenuamente" de um instante (como se fosse UTC). */
export function naiveWallClock(ms: number): WallClock {
  const d = new Date(ms);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() };
}

export const fmtWall = (w: WallClock) => `${pad2(w.d)}/${pad2(w.mo)}/${w.y} ${pad2(w.h)}:${pad2(w.mi)}:${pad2(w.s)}`;
export const fmtWallTime = (w: WallClock) => `${pad2(w.h)}:${pad2(w.mi)}:${pad2(w.s)}`;
export const wallToInput = (w: WallClock) => `${w.y}-${pad2(w.mo)}-${pad2(w.d)}T${pad2(w.h)}:${pad2(w.mi)}:${pad2(w.s)}`;

export function parseInputWall(v: string): WallClock | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(v.trim());
  if (!m) return null;
  const w = { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: +(m[6] ?? 0) };
  if (w.mo < 1 || w.mo > 12 || w.d < 1 || w.d > 31 || w.h > 23 || w.mi > 59 || w.s > 59) return null;
  return w;
}

export function fmtInstant(ms: number, tz: string, withDate = false): string {
  const w = instantToWallClock(ms, tz);
  return withDate ? fmtWall(w) : fmtWallTime(w);
}

export function fmtOffset(minutes: number): string {
  const sign = minutes < 0 ? '−' : '+';
  const a = Math.abs(minutes);
  return `UTC${sign}${a / 60 >= 10 ? '' : ''}${Math.floor(a / 60)}${a % 60 ? ':' + pad2(a % 60) : ''}`;
}

/** Duração em segundos → "mm:ss" ou "h:mm:ss". */
export function fmtDur(sec: number, forceHours = false): string {
  const neg = sec < 0;
  const s = Math.round(Math.abs(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const body = h > 0 || forceHours ? `${pad2(h)}:${pad2(m)}:${pad2(r)}` : `${pad2(m)}:${pad2(r)}`;
  return (neg ? '−' : '') + body;
}

export function parseDur(v: string): number | null {
  const t = v.trim().replace(',', '.');
  if (/^\d+(\.\d+)?$/.test(t)) return parseFloat(t);
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/.exec(t);
  if (!m) return null;
  return (+(m[1] ?? 0)) * 3600 + (+m[2]) * 60 + parseFloat(m[3]);
}

/** Duração curta legível: "3 s", "1 min 05 s" ou "mm:ss" acima de 10 min. */
export function fmtSpan(sec: number): string {
  const s = Math.round(sec);
  if (s < 60) return `${s} s`;
  if (s < 600) return `${Math.floor(s / 60)} min ${pad2(s % 60)} s`;
  return fmtDur(s);
}

export const fmtDelta = (s: number) => `${s > 0 ? '+' : s < 0 ? '−' : '±'}${Math.abs(s)} s`;

export function listTimeZones(): string[] {
  const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
  const zones = intl.supportedValuesOf ? intl.supportedValuesOf('timeZone') : ['America/Sao_Paulo'];
  return zones.includes('UTC') ? zones : ['UTC', ...zones];
}

export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
