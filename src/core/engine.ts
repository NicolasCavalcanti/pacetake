import { CrcCalculator, Decoder, Encoder, Profile, Stream } from '@garmin/fitsdk';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const writeMsg = (enc: Encoder, num: number, mesg: Record<string, unknown>) => (enc as any).onMesg(num, mesg);
import type { Activity, DestinationId, IndicatorKey, Interval, Sample } from './types';
import { INDICATOR_KEYS } from './types';
import { gapThresholdMs, isUsefulSample, sampleHas } from './fit';
import { APP_VERSION, PROFILE_VERSION, destinationById } from './destinations';
import { fmtDelta, tzOffsetMinutes } from './time';
import { buildGpx, type GpxField } from './gpx';
import { t } from '../i18n';

const FIT_EPOCH_MS = 631065600000;
/** Tolerância de borda: amostragem discreta não torna um clipe parcial (CA17). */
export const EDGE_TOLERANCE_MS = 1000;

export interface ClipTiming {
  startMs: number; // C, instante UTC do início do clipe (relógio da câmera)
  durationS: number; // D
  deltaS: number; // Δ = câmera − atividade
}

/** Janela consultada no FIT, na referência da atividade: [C − Δ, C + D − Δ). C em segundos inteiros, como no FIT. */
export function activityWindow(c: ClipTiming): Interval {
  const start = Math.floor(c.startMs / 1000) * 1000 - c.deltaS * 1000;
  return { start, end: start + c.durationS * 1000 };
}

export type CoverageStatus = 'full' | 'partial' | 'none';

/** Trecho do vídeo, em segundos desde o início do clipe. */
export interface Span { fromS: number; toS: number }

/** Um indicador dentro do clipe: amostras, primeira e última, e trechos com dados em que ele falta. */
export interface IndicatorCoverage { key: IndicatorKey; count: number; firstOffsetS: number; lastOffsetS: number; missing: Span[] }

export interface Coverage {
  status: CoverageStatus;
  /** 'none' fora do período da atividade ('outside') ou dentro dela, num trecho sem medições ('nodata'). */
  noneReason?: 'outside' | 'nodata';
  window: Interval;
  sampleCount: number;
  usefulCount: number;
  leadMissingS: number; // posição (no vídeo) em que os dados começam
  trailMissingS: number;
  coveredFromS: number;
  coveredToS: number;
  /** primeira e última amostra com medições dentro do clipe (posição no vídeo) */
  firstSampleS: number;
  lastSampleS: number;
  /** maior espaço entre amostras ainda tratado como gravação contínua */
  maxStepS: number;
  gapsInside: Span[];
  pausesInside: Span[];
  indicators: IndicatorCoverage[];
  /** indicadores da atividade sem nenhuma amostra neste clipe */
  absent: IndicatorKey[];
  timer: TimerSlice;
}

export interface TimerSlice {
  known: boolean;
  activeAtStart: boolean;
  activeS?: number;
  /** eventos dentro da janela, referência da atividade */
  events: { t: number; kind: 'start' | 'stop' }[];
}

export function samplesInWindow(records: Sample[], w: Interval): Sample[] {
  // busca binária pelo primeiro t >= start
  let lo = 0, hi = records.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (records[mid].t < w.start) lo = mid + 1; else hi = mid; }
  const out: Sample[] = [];
  for (let i = lo; i < records.length && records[i].t < w.end; i++) out.push(records[i]);
  return out;
}

/** Reconstrói o estado do temporizador na entrada da janela e recorta seus períodos ativos (RN05). */
export function timerSlice(act: Activity, w: Interval): TimerSlice {
  const evs = act.timerEvents;
  if (!evs.length) return { known: false, activeAtStart: true, events: [] };
  let state: 'start' | 'stop' = 'stop';
  for (const e of evs) { if (e.t <= w.start) state = e.kind; else break; }
  const inside = evs.filter((e) => e.t > w.start && e.t < w.end);
  let active = 0;
  let cur = state, from = w.start;
  for (const e of inside) {
    if (cur === 'start' && e.kind === 'stop') active += e.t - from;
    if (e.kind !== cur) { cur = e.kind; from = e.t; }
  }
  if (cur === 'start') active += w.end - from;
  // fora da sessão não há tempo ativo
  const sessionClip = Math.max(0, Math.min(w.end, act.sessionEnd) - Math.max(w.start, act.sessionStart));
  return { known: true, activeAtStart: state === 'start', activeS: Math.min(active, sessionClip) / 1000, events: inside };
}

/**
 * Trechos com medições contínuas dentro de [from, to): o período com dados ([start, end)) menos as lacunas.
 * As lacunas vão de uma amostra à seguinte; trechos de duração zero (amostra isolada) não contam.
 */
export function coveredIntervals(start: number, end: number, gaps: Interval[], from: number, to: number): Interval[] {
  const lo = Math.max(from, start), hi = Math.min(to, end);
  if (hi <= lo) return [];
  const out: Interval[] = [];
  let cur = lo;
  for (const g of gaps) {
    if (g.end <= cur) continue;
    if (g.start >= hi) break;
    if (g.start > cur) out.push({ start: cur, end: Math.min(g.start, hi) });
    cur = Math.max(cur, g.end);
    if (cur >= hi) break;
  }
  if (cur < hi) out.push({ start: cur, end: hi });
  return out;
}

/** Partes de `base` não cobertas por `cover` (ambos ordenados e sem sobreposição). */
function subtractIntervals(base: Interval[], cover: Interval[]): Interval[] {
  const out: Interval[] = [];
  for (const b of base) {
    let cur = b.start;
    for (const c of cover) {
      if (c.end <= cur) continue;
      if (c.start >= b.end) break;
      if (c.start > cur) out.push({ start: cur, end: c.start });
      cur = Math.max(cur, c.end);
      if (cur >= b.end) break;
    }
    if (cur < b.end) out.push({ start: cur, end: b.end });
  }
  return out;
}

/**
 * Cobertura do clipe pelas medições reais (RF-01): só amostras com indicadores contam.
 * O início e o fim sem dados, as lacunas internas e a falta de cada indicador são apontados por trecho do vídeo;
 * nada é preenchido nem deslocado.
 */
export function computeCoverage(act: Activity, c: ClipTiming): Coverage {
  const w = activityWindow(c);
  const samples = samplesInWindow(act.records, w);
  const useful = samples.filter((s) => isUsefulSample(s));
  const timer = timerSlice(act, w);
  const D = c.durationS;
  const toS = (t: number) => (t - w.start) / 1000;
  const span = (i: Interval): Span => ({ fromS: Math.max(0, toS(i.start)), toS: Math.min(D, toS(i.end)) });
  const maxStepS = gapThresholdMsOf(act) / 1000;
  const covered = coveredIntervals(act.periodStart, act.periodEnd, act.gaps, w.start, w.end);
  const base = { window: w, sampleCount: samples.length, usefulCount: useful.length, timer, maxStepS };
  if (!covered.length || useful.length === 0) {
    const overlapsSession = Math.min(w.end, Math.max(act.sessionEnd, act.periodEnd)) > Math.max(w.start, Math.min(act.sessionStart, act.periodStart));
    return { ...base, status: 'none', noneReason: overlapsSession ? 'nodata' : 'outside', leadMissingS: D, trailMissingS: 0, coveredFromS: 0, coveredToS: 0,
      firstSampleS: 0, lastSampleS: 0, gapsInside: [], pausesInside: [], indicators: [], absent: act.indicators.map((i) => i.key) };
  }
  let lead = covered[0].start - w.start;
  let trail = w.end - covered[covered.length - 1].end;
  if (lead <= EDGE_TOLERANCE_MS) lead = 0;
  if (trail <= EDGE_TOLERANCE_MS) trail = 0;
  const gapsInside: Span[] = [];
  for (let i = 1; i < covered.length; i++) gapsInside.push(span({ start: covered[i - 1].end, end: covered[i].start }));
  const pausesInside = act.pauses.filter((p) => p.end > w.start && p.start < w.end).map(span);
  // cada indicador: trechos com dados em que ele não aparece por mais que o próprio limiar de lacuna
  const indicators: IndicatorCoverage[] = [];
  const absent: IndicatorKey[] = [];
  for (const st of act.indicators) {
    let count = 0, first = 0, last = 0;
    for (const s of useful) if (sampleHas(s, st.key)) { if (!count) first = s.t; last = s.t; count++; }
    if (!count) { absent.push(st.key); continue; }
    const end = st.lastT >= act.periodEnd - 1000 ? act.periodEnd : st.lastT;
    const has = coveredIntervals(st.firstT, end, st.gaps, w.start, w.end);
    const minMs = Math.max(st.gapThrMs, 5000);
    const missing = subtractIntervals(covered, has).filter((m) => m.end - m.start >= minMs).map(span);
    indicators.push({ key: st.key, count, firstOffsetS: toS(first), lastOffsetS: toS(last), missing });
  }
  return {
    ...base,
    status: lead === 0 && trail === 0 ? 'full' : 'partial',
    leadMissingS: lead / 1000,
    trailMissingS: trail / 1000,
    coveredFromS: lead / 1000,
    coveredToS: D - trail / 1000,
    firstSampleS: toS(useful[0].t),
    lastSampleS: toS(useful[useful.length - 1].t),
    gapsInside, pausesInside, indicators, absent,
  };
}

const gapThresholdMsOf = (act: Activity) => gapThresholdMs(act.medianIntervalS);

/**
 * A primeira e a última amostra do arquivo gerado conferem com a cobertura mostrada (RF-01)?
 * Com início ou fim sem dados, a amostra fica na posição anunciada (±1 s de arredondamento);
 * com cobertura desde a borda, a primeira/última amostra fica a no máximo um passo de gravação contínua da borda.
 */
export function coverageMatchesSamples(cov: Coverage, durationS: number, firstPosS: number, lastPosS: number): { start: boolean; end: boolean } {
  const step = cov.maxStepS + 1;
  const start = cov.leadMissingS > 0 ? Math.abs(firstPosS - cov.leadMissingS) <= 1 : firstPosS >= -0.001 && firstPosS <= step;
  const end = cov.trailMissingS > 0 ? lastPosS <= cov.coveredToS + 0.001 && cov.coveredToS - lastPosS <= step : lastPosS <= durationS && durationS - lastPosS <= step;
  return { start: start && Math.abs(firstPosS - cov.firstSampleS) <= 1, end: end && Math.abs(lastPosS - cov.lastSampleS) <= 1 };
}

/** Valor dos indicadores no instante (referência da atividade): amostra mais próxima até 2 s, sem interpolar. */
export function sampleAt(records: Sample[], t: number, maxDistMs = 2000): Sample | undefined {
  let lo = 0, hi = records.length - 1;
  if (hi < 0) return undefined;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (records[mid].t < t) lo = mid + 1; else hi = mid; }
  const cands = [records[lo], records[lo - 1]].filter(Boolean) as Sample[];
  let best: Sample | undefined; let bd = Infinity;
  for (const s of cands) { const d = Math.abs(s.t - t); if (d < bd) { bd = d; best = s; } }
  return bd <= maxDistMs ? best : undefined;
}

// ---------------------------------------------------------------------------------------------
// Geração do derivado

export interface DeriveInput {
  activity: Activity;
  clipName: string;
  timing: ClipTiming;
  destination: DestinationId;
  timeZone: string; // fuso confirmado, para campos de data local
  allowPartial: boolean;
}

export interface Check { id: string; label: string; ok: boolean; detail?: string }

export interface DeriveResult {
  ok: boolean;
  /** falha inesperada na geração deste clipe (os demais seguem) */
  failed?: boolean;
  blockedReason?: string;
  bytes?: Uint8Array;
  fileName?: string;
  coverage: Coverage;
  recordCount: number;
  distanceMode: 'relativa' | 'omitida' | 'ausente';
  distanceTotalM?: number;
  omittedFields: string[];
  fieldsUsed: IndicatorKey[];
  checks: Check[];
  outStart: number;
  outEnd: number;
  activeS?: number;
  /** Alternativa em GPX, para destinos que a aceitam. */
  gpx?: { xml: string; fileName: string; pointCount: number; fields: GpxField[] };
}

export function sanitizeName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '');
  return base.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || t('clipe');
}

export function derivedFileName(clipName: string, dest: DestinationId, partial: boolean, ext: 'fit' | 'gpx' = 'fit'): string {
  return `${sanitizeName(clipName)}_video_${destinationById(dest).fileSuffix}${partial ? t('_parcial') : ''}.${ext}`;
}

const toFitDate = (msv: number) => new Date(Math.floor(msv / 1000) * 1000);

/** Byte de protocolo do cabeçalho. O SDK em JavaScript grava 2, fora do padrão (0x10 ou 0x20);
 * o derivado não usa campos de desenvolvedor nem tipos de 64 bits, então declara 1.0, aceito por qualquer leitor. */
export const FIT_PROTOCOL_1_0 = 0x10;

/** Corrige o byte de protocolo e recalcula o CRC do cabeçalho e o do arquivo. */
export function normalizeFitHeader(b: Uint8Array): Uint8Array {
  const out = b.slice();
  out[1] = FIT_PROTOCOL_1_0;
  if (out[0] >= 14) {
    const h = CrcCalculator.calculateCRC(out, 0, 12);
    out[12] = h & 0xff; out[13] = (h >> 8) & 0xff;
  }
  const f = CrcCalculator.calculateCRC(out, 0, out.length - 2);
  out[out.length - 2] = f & 0xff; out[out.length - 1] = (f >> 8) & 0xff;
  return out;
}

/** Número de série estável (uint32z, nunca 0) para este derivado: muda quando o conteúdo muda. */
function derivedSerial(parts: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < parts.length; i++) { h ^= parts.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h || 1;
}

/** Faixas dos campos antigos (altitude e speed de 16 bits), lidos por apps que ignoram os campos "enhanced". */
const LEGACY_ALT = { min: -500, max: 12606 };
const LEGACY_SPEED_MAX = 65.534;
const legacyAlt = (v: number) => v >= LEGACY_ALT.min && v <= LEGACY_ALT.max;
const legacySpeed = (v: number) => v >= 0 && v <= LEGACY_SPEED_MAX;

export function deriveFit(inp: DeriveInput): DeriveResult {
  const { activity: act, timing } = inp;
  const coverage = computeCoverage(act, timing);
  const deltaMs = timing.deltaS * 1000;
  const C = Math.floor(timing.startMs / 1000) * 1000;
  const endOut = C + timing.durationS * 1000;
  const base: DeriveResult = {
    ok: false, coverage, recordCount: 0, distanceMode: 'ausente', omittedFields: [], fieldsUsed: [], checks: [], outStart: C, outEnd: endOut,
  };
  if (!Number.isInteger(timing.deltaS)) return { ...base, blockedReason: t('O ajuste deve ser em segundos inteiros.') };
  if (!(timing.durationS > 0)) return { ...base, blockedReason: t('A duração do clipe precisa ser positiva.') };
  if (coverage.status === 'none') return { ...base, blockedReason: t('Este clipe está fora do período registrado. Revise o horário ou selecione outra atividade.') };
  if (coverage.status === 'partial' && !inp.allowPartial) return { ...base, blockedReason: t('Cobertura parcial: confirme que deseja gerar com os dados disponíveis.') };

  const samples = samplesInWindow(act.records, coverage.window);
  const dest = destinationById(inp.destination);

  // Distância relativa ao trecho (RN08)
  let distanceMode: DeriveResult['distanceMode'] = 'ausente';
  let distRef: number | undefined; let distTotal: number | undefined;
  const distVals = samples.filter((s) => s.dist !== undefined).map((s) => s.dist as number);
  if (distVals.length) {
    let monotonic = true;
    for (let i = 1; i < distVals.length; i++) if (distVals[i] < distVals[i - 1] - 0.5) { monotonic = false; break; }
    if (monotonic) { distanceMode = 'relativa'; distRef = distVals[0]; distTotal = distVals[distVals.length - 1] - distVals[0]; }
    else distanceMode = 'omitida';
  }

  const omitted = new Set<string>(act.omittedRecordFields);
  if (act.developerFieldCount) omitted.add(t('campos de desenvolvedor'));
  if (distanceMode === 'omitida') omitted.add(t('distance (queda ou reinício não interpretado)'));
  if (!coverage.timer.known) omitted.add(t('tempo ativo do temporizador (sem eventos na origem)'));

  const enc = new Encoder();
  const ts = (t: number) => toFitDate(t);
  // Identificação própria da ferramenta (RN10): fabricante "development", sem se passar pelo relógio.
  const serialNumber = derivedSerial(`${act.sha256}|${inp.clipName}|${timing.startMs}|${timing.durationS}|${timing.deltaS}`);
  writeMsg(enc, Profile.MesgNum.FILE_ID, { type: 'activity', manufacturer: 'development', product: 0, serialNumber, timeCreated: ts(C), productName: 'PaceTake' });
  writeMsg(enc, Profile.MesgNum.FILE_CREATOR, { softwareVersion: 1 });
  writeMsg(enc, Profile.MesgNum.DEVICE_INFO, { timestamp: ts(C), deviceIndex: 'creator', manufacturer: 'development', product: 0, productName: 'PaceTake ' + APP_VERSION });

  // Eventos do temporizador deslocados por Δ (RN03/RN05)
  type Ev = { t: number; kind: 'start' | 'stop' };
  const outEvents: Ev[] = [];
  if (coverage.timer.known) {
    outEvents.push({ t: C, kind: 'start' });
    if (!coverage.timer.activeAtStart) outEvents.push({ t: C, kind: 'stop' });
    for (const e of coverage.timer.events) outEvents.push({ t: e.t + deltaMs, kind: e.kind });
  } else {
    outEvents.push({ t: C, kind: 'start' });
  }

  const used = new Set<IndicatorKey>();
  const records: Record<string, unknown>[] = [];
  for (const s of samples) {
    const r: Record<string, unknown> = { timestamp: ts(s.t + deltaMs) };
    if (s.lat !== undefined && s.lon !== undefined) { r.positionLat = s.lat; r.positionLong = s.lon; used.add('position'); }
    if (s.alt !== undefined) { r.enhancedAltitude = s.alt; if (legacyAlt(s.alt)) r.altitude = s.alt; used.add('altitude'); }
    if (s.speed !== undefined) { r.enhancedSpeed = s.speed; if (legacySpeed(s.speed)) r.speed = s.speed; used.add('speed'); }
    if (distanceMode === 'relativa' && s.dist !== undefined) { r.distance = Math.max(0, s.dist - (distRef as number)); used.add('distance'); }
    if (s.hr !== undefined) { r.heartRate = s.hr; used.add('heartRate'); }
    if (s.cad !== undefined) { r.cadence = s.cad; used.add('cadence'); if (s.fcad !== undefined) r.fractionalCadence = s.fcad; }
    if (s.power !== undefined) { r.power = s.power; used.add('power'); }
    if (s.temp !== undefined) { r.temperature = s.temp; used.add('temperature'); }
    if (Object.keys(r).length > 1) records.push(r);
  }

  // intercala eventos e registros por horário
  let ei = 0;
  const writeEvent = (e: Ev) => writeMsg(enc, Profile.MesgNum.EVENT, { timestamp: ts(e.t), event: 'timer', eventType: e.kind === 'start' ? 'start' : 'stopAll', eventGroup: 0 });
  for (const r of records) {
    const t = (r.timestamp as Date).getTime();
    while (ei < outEvents.length && outEvents[ei].t <= t) writeEvent(outEvents[ei++]);
    writeMsg(enc, Profile.MesgNum.RECORD, r);
  }
  while (ei < outEvents.length) writeEvent(outEvents[ei++]);
  const endTs = ts(endOut);
  writeMsg(enc, Profile.MesgNum.EVENT, { timestamp: endTs, event: 'timer', eventType: 'stopAll', eventGroup: 0 });

  // Resumos recalculados apenas para o trecho (RN10)
  const maxOf = (f: (s: Sample) => number | undefined) => {
    let m: number | undefined; for (const s of samples) { const v = f(s); if (v !== undefined && (m === undefined || v > m)) m = v; } return m;
  };
  const summary: Record<string, unknown> = {
    timestamp: endTs, startTime: ts(C), totalElapsedTime: timing.durationS,
    sport: act.sport, subSport: act.subSport ?? 'generic',
  };
  if (coverage.timer.known && coverage.timer.activeS !== undefined) summary.totalTimerTime = coverage.timer.activeS;
  if (distanceMode === 'relativa') summary.totalDistance = distTotal;
  const maxHr = maxOf((s) => s.hr); if (maxHr !== undefined) summary.maxHeartRate = maxHr;
  const maxSp = maxOf((s) => s.speed); if (maxSp !== undefined) { summary.enhancedMaxSpeed = maxSp; if (legacySpeed(maxSp)) summary.maxSpeed = maxSp; }
  const firstPos = samples.find((s) => s.lat !== undefined);
  if (firstPos) { summary.startPositionLat = firstPos.lat; summary.startPositionLong = firstPos.lon; }

  writeMsg(enc, Profile.MesgNum.LAP, { ...summary, messageIndex: 0, event: 'lap', eventType: 'stop', lapTrigger: 'sessionEnd' });
  writeMsg(enc, Profile.MesgNum.SESSION, { ...summary, messageIndex: 0, event: 'session', eventType: 'stop', firstLapIndex: 0, numLaps: 1, trigger: 'activityEnd' });
  const offMin = tzOffsetMinutes(inp.timeZone, endOut);
  const activityMesg: Record<string, unknown> = {
    timestamp: endTs, numSessions: 1, type: 'manual', event: 'activity', eventType: 'stop',
    localTimestamp: Math.floor((endOut + offMin * 60000 - FIT_EPOCH_MS) / 1000),
  };
  if (summary.totalTimerTime !== undefined) activityMesg.totalTimerTime = summary.totalTimerTime;
  writeMsg(enc, Profile.MesgNum.ACTIVITY, activityMesg);
  const bytes = normalizeFitHeader(enc.close());

  const partial = coverage.status === 'partial';
  const result: DeriveResult = {
    ...base,
    bytes,
    fileName: derivedFileName(inp.clipName, inp.destination, partial),
    recordCount: records.length,
    distanceMode,
    distanceTotalM: distTotal,
    omittedFields: [...omitted].sort(),
    fieldsUsed: INDICATOR_KEYS.filter((k) => used.has(k)),
    activeS: coverage.timer.activeS,
  };
  result.checks = validateDerived(bytes, inp, result, samples);
  result.ok = result.checks.every((c) => c.ok);
  if (!result.ok) { result.blockedReason = t('O arquivo gerado não passou na validação interna e não será entregue.'); delete result.bytes; return result; }
  if (dest.gpxAlternative) {
    const g = buildGpx({
      name: inp.clipName, sport: act.sport, creator: `PaceTake ${APP_VERSION}`, startMs: C, samples, deltaMs,
      description: t('Gerado pelo PaceTake a partir de {file} para o clipe {clip}. Horários ajustados em {delta} (câmera − atividade).', { file: act.fileName, clip: inp.clipName, delta: fmtDelta(timing.deltaS) }),
    });
    if (g) result.gpx = { xml: g.xml, fileName: derivedFileName(inp.clipName, inp.destination, partial, 'gpx'), pointCount: g.pointCount, fields: g.fields };
  }
  return result;
}

/** Resultado de um clipe cuja geração falhou de forma inesperada: o motivo fica registrado e os demais clipes seguem (RF-06). */
export function failedResult(message: string, act: Activity | null, timing: ClipTiming | undefined): DeriveResult {
  let coverage: Coverage;
  try { coverage = computeCoverage(act!, timing!); } catch {
    coverage = { status: 'none', window: { start: 0, end: 0 }, sampleCount: 0, usefulCount: 0, leadMissingS: 0, trailMissingS: 0, coveredFromS: 0, coveredToS: 0,
      firstSampleS: 0, lastSampleS: 0, maxStepS: 0, gapsInside: [], pausesInside: [], indicators: [], absent: [], timer: { known: false, activeAtStart: true, events: [] } };
  }
  return { ok: false, failed: true, blockedReason: t('Falha inesperada ao gerar este clipe: {msg}', { msg: message }), coverage, recordCount: 0,
    distanceMode: 'ausente', omittedFields: [], fieldsUsed: [], checks: [], outStart: 0, outEnd: 0 };
}

/** Reabre o FIT gerado e confere integridade binária e invariantes semânticos (RF10/RN11). */
export function validateDerived(bytes: Uint8Array, inp: DeriveInput, res: DeriveResult, srcSamples: Sample[]): Check[] {
  const checks: Check[] = [];
  const add = (id: string, label: string, ok: boolean, detail?: string) => checks.push({ id, label, ok, detail });
  const stream = Stream.fromByteArray(bytes);
  const dec = new Decoder(stream);
  const sig = dec.isFIT();
  add('assinatura', t('Assinatura FIT'), sig);
  const integ = sig && dec.checkIntegrity();
  add('crc', t('Tamanho e CRC'), integ);
  add('cabecalho', t('Cabeçalho no padrão FIT 1.0'), bytes[0] === 14 && bytes[1] === FIT_PROTOCOL_1_0 && CrcCalculator.calculateCRC(bytes, 0, 12) === (bytes[12] | (bytes[13] << 8)));
  if (!integ) return checks;
  const { messages, errors } = dec.read();
  add('leitura', t('Leitura completa sem erros'), errors.length === 0, errors.length ? String(errors[0]) : undefined);
  const m = messages as Record<string, Record<string, unknown>[] | undefined>;
  add('tipo', t('Tipo atividade e sessão única'), m.fileIdMesgs?.[0]?.type === 'activity' && (m.sessionMesgs?.length ?? 0) === 1 && (m.lapMesgs?.length ?? 0) === 1);
  const recs = m.recordMesgs ?? [];
  add('contagem', t('Registros da janela selecionados'), recs.length === res.recordCount && res.recordCount === srcSamples.filter((s) => isUsefulSample(s)).length,
    t('{n} registros', { n: recs.length }));
  const C = res.outStart, E = res.outEnd;
  const times = recs.map((r) => (r.timestamp as Date).getTime());
  const inWin = times.every((t) => t >= C && t < E);
  add('janela', t('Registros dentro do intervalo do vídeo'), inWin);
  let ordered = true; for (let i = 1; i < times.length; i++) if (times[i] <= times[i - 1]) ordered = false;
  add('ordem', t('Ordem cronológica'), ordered);
  // ajuste aplicado exatamente uma vez
  const delta = inp.timing.deltaS * 1000;
  const once = srcSamples.filter((s) => isUsefulSample(s)).every((s, i) => times[i] === s.t + delta);
  add('ajuste', t('Ajuste aplicado uma única vez'), once);
  const sess = m.sessionMesgs?.[0];
  const sStart = (sess?.startTime as Date | undefined)?.getTime();
  add('resumo', t('Início e duração da sessão iguais ao clipe'), sStart === C && Math.abs(((sess?.totalElapsedTime as number) ?? -1) - inp.timing.durationS) < 0.002);
  // primeira e última amostra conferem com a cobertura mostrada na prévia (RF-01)
  if (times.length) {
    const firstPos = (times[0] - C) / 1000, lastPos = (times[times.length - 1] - C) / 1000;
    const m = coverageMatchesSamples(res.coverage, inp.timing.durationS, firstPos, lastPos);
    add('previa', t('Início dos dados confere com a prévia'), m.start, t('dados a partir de {s} s', { s: firstPos.toFixed(0) }));
    add('previa-fim', t('Fim dos dados confere com a prévia'), m.end, t('dados até {s} s', { s: lastPos.toFixed(0) }));
  }
  if (res.distanceMode === 'relativa') {
    const d0 = recs.find((r) => typeof r.distance === 'number')?.distance as number | undefined;
    add('distancia', t('Distância começa em zero no trecho'), d0 !== undefined && Math.abs(d0) < 0.01);
  }
  // nenhuma medição inventada: campos presentes só onde havia na origem
  const usefulSrc = srcSamples.filter((x) => isUsefulSample(x));
  const fabricated = recs.some((r, i) => {
    const s = usefulSrc[i];
    if (!s) return true;
    return (r.heartRate !== undefined && !sampleHas(s, 'heartRate')) || (r.enhancedSpeed !== undefined && !sampleHas(s, 'speed'));
  });
  add('sem-invencao', t('Nenhuma medição preenchida artificialmente'), !fabricated);
  return checks;
}
