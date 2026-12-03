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

/** Converte um horário de parede (data/hora local) num fuso para o instante UTC. */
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
