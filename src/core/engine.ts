import { Decoder, Encoder, Profile, Stream } from '@garmin/fitsdk';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const writeMsg = (enc: Encoder, num: number, mesg: Record<string, unknown>) => (enc as any).onMesg(num, mesg);
import type { Activity, DestinationId, IndicatorKey, Interval, Sample } from './types';
import { INDICATOR_KEYS } from './types';
import { indicatorStats, isUsefulSample, sampleHas } from './fit';
import { APP_VERSION, PROFILE_VERSION, destinationById } from './destinations';
import { tzOffsetMinutes } from './time';

const FIT_EPOCH_MS = 631065600000;
/** Tolerância de borda: amostragem discreta não torna um clipe parcial (CA17). */
export const EDGE_TOLERANCE_MS = 1000;

export interface ClipTiming {
  startMs: number; // C, instante UTC do início do clipe (relógio da câmera)
  durationS: number; // D
  deltaS: number; // Δ = câmera − atividade
}

/** Janela consultada no FIT, na referência da atividade: [C − Δ, C + D − Δ). */
export function activityWindow(c: ClipTiming): Interval {
  const start = c.startMs - c.deltaS * 1000;
  return { start, end: start + c.durationS * 1000 };
}

export type CoverageStatus = 'full' | 'partial' | 'none';

export interface IndicatorCoverage { key: IndicatorKey; count: number; firstOffsetS: number; lastOffsetS: number }

export interface Coverage {
  status: CoverageStatus;
  window: Interval;
  sampleCount: number;
  usefulCount: number;
  leadMissingS: number; // posição (no vídeo) em que os dados começam
  trailMissingS: number;
  coveredFromS: number;
  coveredToS: number;
  gapsInside: { fromS: number; toS: number }[];
  pausesInside: { fromS: number; toS: number }[];
  indicators: IndicatorCoverage[];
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

export function computeCoverage(act: Activity, c: ClipTiming): Coverage {
  const w = activityWindow(c);
  const samples = samplesInWindow(act.records, w);
  const useful = samples.filter((s) => isUsefulSample(s));
  const timer = timerSlice(act, w);
  const toS = (t: number) => (t - w.start) / 1000;
  const iStart = Math.max(w.start, act.periodStart);
  const iEnd = Math.min(w.end, act.periodEnd);
  const base = { window: w, sampleCount: samples.length, usefulCount: useful.length, timer };
  if (iEnd <= iStart || useful.length === 0) {
    return { ...base, status: 'none', leadMissingS: c.durationS, trailMissingS: 0, coveredFromS: 0, coveredToS: 0, gapsInside: [], pausesInside: [], indicators: [] };
  }
  let lead = iStart - w.start;
  let trail = w.end - iEnd;
  if (lead <= EDGE_TOLERANCE_MS) lead = 0;
  if (trail <= EDGE_TOLERANCE_MS) trail = 0;
  const gapsInside = act.gaps
    .filter((g) => g.end > w.start && g.start < w.end)
    .map((g) => ({ fromS: Math.max(0, toS(g.start)), toS: Math.min(c.durationS, toS(g.end)) }));
  const pausesInside = act.pauses
    .filter((p) => p.end > w.start && p.start < w.end)
    .map((p) => ({ fromS: Math.max(0, toS(p.start)), toS: Math.min(c.durationS, toS(p.end)) }));
  const indicators = indicatorStats(samples).map((s) => ({ key: s.key, count: s.count, firstOffsetS: toS(s.firstT), lastOffsetS: toS(s.lastT) }));
  return {
    ...base,
    status: lead === 0 && trail === 0 ? 'full' : 'partial',
    leadMissingS: lead / 1000,
    trailMissingS: trail / 1000,
    coveredFromS: lead / 1000,
    coveredToS: c.durationS - trail / 1000,
    gapsInside, pausesInside, indicators,
  };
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
}

export function sanitizeName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '');
  return base.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'clipe';
}

export function derivedFileName(clipName: string, dest: DestinationId, partial: boolean): string {
  return `${sanitizeName(clipName)}_video_${destinationById(dest).fileSuffix}${partial ? '_parcial' : ''}.fit`;
}

const toFitDate = (msv: number) => new Date(Math.floor(msv / 1000) * 1000);

export function deriveFit(inp: DeriveInput): DeriveResult {
  const { activity: act, timing } = inp;
  const coverage = computeCoverage(act, timing);
  const deltaMs = timing.deltaS * 1000;
  const C = Math.floor(timing.startMs / 1000) * 1000;
  const endOut = C + timing.durationS * 1000;
  const base: DeriveResult = {
    ok: false, coverage, recordCount: 0, distanceMode: 'ausente', omittedFields: [], fieldsUsed: [], checks: [], outStart: C, outEnd: endOut,
  };
  if (!Number.isInteger(timing.deltaS)) return { ...base, blockedReason: 'O ajuste deve ser em segundos inteiros.' };
  if (!(timing.durationS > 0)) return { ...base, blockedReason: 'A duração do clipe precisa ser positiva.' };
  if (coverage.status === 'none') return { ...base, blockedReason: 'Este clipe está fora do período registrado. Revise o horário ou selecione outra atividade.' };
  if (coverage.status === 'partial' && !inp.allowPartial) return { ...base, blockedReason: 'Cobertura parcial: confirme que deseja gerar com os dados disponíveis.' };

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
  if (act.developerFieldCount) omitted.add('campos de desenvolvedor');
  if (distanceMode === 'omitida') omitted.add('distance (queda ou reinício não interpretado)');
  if (!coverage.timer.known) omitted.add('tempo ativo do temporizador (sem eventos na origem)');

  const enc = new Encoder();
  const ts = (t: number) => toFitDate(t);
  writeMsg(enc, Profile.MesgNum.FILE_ID, { type: 'activity', manufacturer: 'development', product: 0, timeCreated: ts(C), productName: 'PaceTake' });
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
    if (s.alt !== undefined) { r.enhancedAltitude = s.alt; used.add('altitude'); }
    if (s.speed !== undefined) { r.enhancedSpeed = s.speed; used.add('speed'); }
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
  const maxSp = maxOf((s) => s.speed); if (maxSp !== undefined) summary.enhancedMaxSpeed = maxSp;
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
  const bytes = enc.close();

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
  void dest;
  result.checks = validateDerived(bytes, inp, result, samples);
  result.ok = result.checks.every((c) => c.ok);
  if (!result.ok) { result.blockedReason = 'O arquivo gerado não passou na validação interna e não será entregue.'; delete result.bytes; }
  return result;
}

/** Reabre o FIT gerado e confere integridade binária e invariantes semânticos (RF10/RN11). */
export function validateDerived(bytes: Uint8Array, inp: DeriveInput, res: DeriveResult, srcSamples: Sample[]): Check[] {
  const checks: Check[] = [];
  const add = (id: string, label: string, ok: boolean, detail?: string) => checks.push({ id, label, ok, detail });
  const stream = Stream.fromByteArray(bytes);
  const dec = new Decoder(stream);
  const sig = dec.isFIT();
  add('assinatura', 'Assinatura FIT', sig);
  const integ = sig && dec.checkIntegrity();
  add('crc', 'Tamanho e CRC', integ);
  if (!integ) return checks;
  const { messages, errors } = dec.read();
  add('leitura', 'Leitura completa sem erros', errors.length === 0, errors.length ? String(errors[0]) : undefined);
  const m = messages as Record<string, Record<string, unknown>[] | undefined>;
  add('tipo', 'Tipo atividade e sessão única', m.fileIdMesgs?.[0]?.type === 'activity' && (m.sessionMesgs?.length ?? 0) === 1 && (m.lapMesgs?.length ?? 0) === 1);
  const recs = m.recordMesgs ?? [];
  add('contagem', 'Registros da janela selecionados', recs.length === res.recordCount && res.recordCount === srcSamples.filter((s) => isUsefulSample(s)).length,
    `${recs.length} registros`);
  const C = res.outStart, E = res.outEnd;
  const times = recs.map((r) => (r.timestamp as Date).getTime());
  const inWin = times.every((t) => t >= C && t < E);
  add('janela', 'Registros dentro do intervalo do vídeo', inWin);
  let ordered = true; for (let i = 1; i < times.length; i++) if (times[i] <= times[i - 1]) ordered = false;
  add('ordem', 'Ordem cronológica', ordered);
  // ajuste aplicado exatamente uma vez
  const delta = inp.timing.deltaS * 1000;
  const once = srcSamples.filter((s) => isUsefulSample(s)).every((s, i) => times[i] === s.t + delta);
  add('ajuste', 'Ajuste aplicado uma única vez', once);
  const sess = m.sessionMesgs?.[0];
  const sStart = (sess?.startTime as Date | undefined)?.getTime();
  add('resumo', 'Início e duração da sessão iguais ao clipe', sStart === C && Math.abs(((sess?.totalElapsedTime as number) ?? -1) - inp.timing.durationS) < 0.002);
  // posição da primeira amostra confere com a prévia
  if (times.length) {
    const firstPos = (times[0] - C) / 1000;
    const expected = res.coverage.leadMissingS;
    add('previa', 'Início dos dados confere com a prévia', Math.abs(firstPos - expected) <= 1.0 || (expected === 0 && firstPos <= 1.0), `dados a partir de ${firstPos.toFixed(0)} s`);
  }
  if (res.distanceMode === 'relativa') {
    const d0 = recs.find((r) => typeof r.distance === 'number')?.distance as number | undefined;
    add('distancia', 'Distância começa em zero no trecho', d0 !== undefined && Math.abs(d0) < 0.01);
  }
  // nenhuma medição inventada: campos presentes só onde havia na origem
  const usefulSrc = srcSamples.filter((x) => isUsefulSample(x));
  const fabricated = recs.some((r, i) => {
    const s = usefulSrc[i];
    if (!s) return true;
    return (r.heartRate !== undefined && !sampleHas(s, 'heartRate')) || (r.enhancedSpeed !== undefined && !sampleHas(s, 'speed'));
  });
  add('sem-invencao', 'Nenhuma medição preenchida artificialmente', !fabricated);
  return checks;
}
