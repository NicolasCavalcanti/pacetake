import { Decoder, Stream } from '@garmin/fitsdk';
import type { Activity, FitAnalysisError, IndicatorKey, IndicatorStat, Interval, Sample, TimerEvt } from './types';
import { INDICATOR_KEYS } from './types';
import { sha256Js } from './sha256';
import { fmtDec, t, tk } from '../i18n';

export const FIT_MAX_BYTES = 10 * 1024 * 1024;
export const SUPPORTED_SPORTS = ['running', 'walking', 'cycling', 'hiking'];
/** Rótulos (texto-fonte; traduza com t()). */
export const SPORT_LABEL: Record<string, string> = {
  running: tk('Corrida'), walking: tk('Caminhada'), cycling: tk('Ciclismo'), hiking: tk('Caminhada (trilha)'),
};
const MAX_RECORDS = 24 * 3600 * 2; // 24 h a 2 amostras/s

const KNOWN_RECORD_FIELDS = new Set([
  'timestamp', 'positionLat', 'positionLong', 'altitude', 'enhancedAltitude', 'speed', 'enhancedSpeed',
  'distance', 'heartRate', 'cadence', 'fractionalCadence', 'power', 'temperature', 'developerFields',
]);

const ms = (d: unknown): number | undefined => (d instanceof Date ? d.getTime() : undefined);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  if (!globalThis.crypto?.subtle) return sha256Js(bytes);
  const buf = await crypto.subtle.digest('SHA-256', bytes as unknown as ArrayBuffer);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function hasFitSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 12 && bytes[8] === 0x2e && bytes[9] === 0x46 && bytes[10] === 0x49 && bytes[11] === 0x54;
}

function sampleHas(s: Sample, k: IndicatorKey): boolean {
  switch (k) {
    case 'position': return s.lat !== undefined && s.lon !== undefined;
    case 'speed': return s.speed !== undefined;
    case 'distance': return s.dist !== undefined;
    case 'altitude': return s.alt !== undefined;
    case 'heartRate': return s.hr !== undefined;
    case 'cadence': return s.cad !== undefined;
    case 'power': return s.power !== undefined;
    case 'temperature': return s.temp !== undefined;
  }
}
export { sampleHas };

export function isUsefulSample(s: Sample, keys: IndicatorKey[] = INDICATOR_KEYS): boolean {
  return keys.some((k) => sampleHas(s, k));
}

export function median(values: number[]): number {
  if (!values.length) return 1;
  const v = [...values].sort((a, b) => a - b);
  return v[Math.floor(v.length / 2)];
}

/** Limiar de lacuna: espaço entre amostras maior que 3× o intervalo típico (no mínimo 5 s).
 *  Abaixo dele, a gravação é contínua (inclusive com gravação inteligente, a cada poucos segundos). */
export const gapThresholdMs = (medianS: number) => Math.max(5, medianS * 3) * 1000;

/** Lacunas entre instantes consecutivos (ordenados) maiores que o limiar. */
function gapsOf(times: number[], thrMs: number): Interval[] {
  const gaps: Interval[] = [];
  for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] > thrMs) gaps.push({ start: times[i - 1], end: times[i] });
  return gaps;
}

/** Intervalos sem amostras: espaço entre registros consecutivos maior que o limiar. */
export function findGaps(records: Sample[], medianS: number): Interval[] {
  return gapsOf(records.map((r) => r.t), gapThresholdMs(medianS));
}

/** Presença de cada indicador: contagem, primeira e última amostra e lacunas próprias (RF-01). */
export function indicatorStats(records: Sample[]): IndicatorStat[] {
  const out: IndicatorStat[] = [];
  for (const key of INDICATOR_KEYS) {
    const times: number[] = [];
    for (const r of records) if (sampleHas(r, key)) times.push(r.t);
    if (!times.length) continue;
    const steps: number[] = [];
    for (let i = 1; i < times.length; i++) steps.push((times[i] - times[i - 1]) / 1000);
    const gapThrMs = gapThresholdMs(median(steps));
    out.push({ key, count: times.length, firstT: times[0], lastT: times[times.length - 1], gaps: gapsOf(times, gapThrMs), gapThrMs });
  }
  return out;
}

/** Pausas a partir dos eventos do temporizador (stop → start seguinte). */
export function pausesFromTimer(events: TimerEvt[], sessionEnd: number): Interval[] {
  const out: Interval[] = [];
  let stopAt: number | null = null;
  for (const e of events) {
    if (e.kind === 'stop' && stopAt === null) stopAt = e.t;
    else if (e.kind === 'start' && stopAt !== null) { if (e.t > stopAt) out.push({ start: stopAt, end: e.t }); stopAt = null; }
  }
  // um stop final sem retomada é o fim da atividade, não uma pausa
  void sessionEnd;
  return out;
}

export function analyzeFit(bytes: Uint8Array, fileName: string, sha256: string): { activity?: Activity; error?: FitAnalysisError } {
  if (bytes.length > FIT_MAX_BYTES) {
    return { error: { kind: 'too-large', message: t('O arquivo tem {mib} MiB. O limite atual é 10 MiB por atividade.', { mib: fmtDec(bytes.length / 1048576, 1) }) } };
  }
  if (!hasFitSignature(bytes)) {
    return { error: { kind: 'not-fit', message: t('Este arquivo não é um FIT. Exporte a atividade em formato .fit no app do relógio e selecione de novo.') } };
  }
  const stream = Stream.fromByteArray(bytes);
  const decoder = new Decoder(stream);
  if (!decoder.isFIT()) {
    return { error: { kind: 'not-fit', message: t('O cabeçalho não corresponde a um arquivo FIT válido.') } };
  }
  if (!decoder.checkIntegrity()) {
    return { error: { kind: 'corrupt', message: t('O arquivo FIT está incompleto ou corrompido (tamanho ou CRC não conferem). Exporte a atividade novamente.') } };
  }
  const { messages, errors } = decoder.read({ includeUnknownData: true, mergeHeartRates: true });
  if (errors.length) {
    return { error: { kind: 'corrupt', message: t('Não foi possível ler o FIT por completo. Exporte a atividade novamente.'), detail: String((errors[0] as Error)?.message ?? errors[0]) } };
  }
  const m = messages as Record<string, Record<string, unknown>[] | undefined>;
  const fileId = m.fileIdMesgs?.[0];
  if (!fileId || fileId.type !== 'activity') {
    return { error: { kind: 'unsupported', message: t('Este FIT não é de atividade (tipo: {type}). Selecione o arquivo de um treino.', { type: String(fileId?.type ?? t('desconhecido')) }) } };
  }
  const sessions = m.sessionMesgs ?? [];
  if (sessions.length === 0) {
    return { error: { kind: 'unsupported', message: t('O FIT não tem sessão de atividade. Exporte a atividade concluída novamente.') } };
  }
  if (sessions.length > 1) {
    return { error: { kind: 'unsupported', message: t('O FIT tem {n} sessões (multiesporte). Nesta versão, use uma atividade com uma única sessão.', { n: sessions.length }) } };
  }
  const session = sessions[0];
  const sport = String(session.sport ?? 'generic');
  if (!SUPPORTED_SPORTS.includes(sport)) {
    return { error: { kind: 'unsupported', message: t('O esporte "{sport}" ainda não faz parte do perfil suportado. Nesta versão: corrida, caminhada e ciclismo.', { sport }) } };
  }

  const rawRecords = m.recordMesgs ?? [];
  if (rawRecords.length > MAX_RECORDS) {
    return { error: { kind: 'too-large', message: t('A atividade tem registros demais para o limite atual (24 h).') } };
  }
  const omitted = new Set<string>();
  let unknownFieldCount = 0;
  let developerFieldCount = 0;
  const records: Sample[] = [];
  for (const r of rawRecords) {
    const ts = ms(r.timestamp);
    if (ts === undefined) continue;
    for (const k of Object.keys(r)) {
      if (KNOWN_RECORD_FIELDS.has(k)) continue;
      if (/^\d+$/.test(k)) unknownFieldCount++;
      omitted.add(/^\d+$/.test(k) ? t('campo desconhecido #{k}', { k }) : k);
    }
    if (r.developerFields && typeof r.developerFields === 'object') developerFieldCount += Object.keys(r.developerFields).length;
    const s: Sample = { t: ts };
    const lat = num(r.positionLat), lon = num(r.positionLong);
    if (lat !== undefined && lon !== undefined && !(lat === 0 && lon === 0)) { s.lat = lat; s.lon = lon; }
    const alt = num(r.enhancedAltitude) ?? num(r.altitude); if (alt !== undefined) s.alt = alt;
    const sp = num(r.enhancedSpeed) ?? num(r.speed); if (sp !== undefined) s.speed = sp;
    const di = num(r.distance); if (di !== undefined) s.dist = di;
    const hr = num(r.heartRate); if (hr !== undefined && hr > 0) s.hr = hr;
    const cad = num(r.cadence); if (cad !== undefined) s.cad = cad;
    const fc = num(r.fractionalCadence); if (fc !== undefined) s.fcad = fc;
    const pw = num(r.power); if (pw !== undefined) s.power = pw;
    const tp = num(r.temperature); if (tp !== undefined) s.temp = tp;
    records.push(s);
  }
  records.sort((a, b) => a.t - b.t);
  // remove timestamps duplicados mantendo o primeiro
  const dedup: Sample[] = [];
  for (const r of records) if (!dedup.length || dedup[dedup.length - 1].t !== r.t) dedup.push(r);
  // Só amostras com medições contam como dados: registros só com horário não antecipam a cobertura (RF-01).
  const useful = dedup.filter((r) => isUsefulSample(r));
  const emptyRecordCount = dedup.length - useful.length;
  if (useful.length === 0) {
    return { error: { kind: 'no-data', message: t('O FIT foi lido, mas não tem registros com medições utilizáveis.') } };
  }

  const timerEvents: TimerEvt[] = [];
  for (const e of m.eventMesgs ?? []) {
    if (e.event !== 'timer') continue;
    const t = ms(e.timestamp); if (t === undefined) continue;
    const et = String(e.eventType);
    if (et === 'start') timerEvents.push({ t, kind: 'start' });
    else if (et.startsWith('stop')) timerEvents.push({ t, kind: 'stop' });
  }
  timerEvents.sort((a, b) => a.t - b.t);

  const sessionStart = ms(session.startTime) ?? useful[0].t;
  const elapsedS = num(session.totalElapsedTime) ?? (useful[useful.length - 1].t - sessionStart) / 1000;
  const sessionEnd = sessionStart + elapsedS * 1000;
  const firstUseful = useful[0].t, lastUseful = useful[useful.length - 1].t;
  const periodStart = firstUseful;
  const periodEnd = Math.min(Math.max(sessionEnd, lastUseful), lastUseful + 1000);

  const intervals: number[] = [];
  for (let i = 1; i < useful.length; i++) intervals.push((useful[i].t - useful[i - 1].t) / 1000);
  const medianIntervalS = median(intervals);

  const warnings: string[] = [];
  if (timerEvents.length === 0) warnings.push(t('O FIT não tem eventos de temporizador. O tempo ativo de cada trecho não poderá ser reconstruído e ficará fora dos arquivos gerados.'));
  if (firstUseful - sessionStart > 2000) warnings.push(t('As medições começam {s} s depois do início da sessão.', { s: Math.round((firstUseful - sessionStart) / 1000) }));
  if (emptyRecordCount > 0) warnings.push(t('{n} registro(s) só com horário, sem medições, foram ignorados. Eles não contam como dados disponíveis.', { n: emptyRecordCount }));
  if (unknownFieldCount > 0 || developerFieldCount > 0) warnings.push(t('O FIT tem campos adicionais não reconhecidos. Eles não entram nos arquivos gerados e aparecem no relatório.'));

  const act = m.activityMesgs?.[0];
  let localOffsetMin: number | undefined;
  if (act && num(act.localTimestamp) !== undefined && ms(act.timestamp) !== undefined) {
    const localMs = (act.localTimestamp as number) * 1000 + 631065600000;
    localOffsetMin = Math.round((localMs - (ms(act.timestamp) as number)) / 60000 / 15) * 15;
  }

  return {
    activity: {
      fileName, size: bytes.length, sha256, sport,
      subSport: session.subSport ? String(session.subSport) : undefined,
      manufacturer: fileId.manufacturer !== undefined ? String(fileId.manufacturer) : undefined,
      product: fileId.productName ? String(fileId.productName) : fileId.product !== undefined ? String(fileId.product) : undefined,
      sessionStart, sessionEnd, elapsedS,
      timerS: num(session.totalTimerTime),
      totalDistanceM: num(session.totalDistance),
      periodStart, periodEnd,
      records: useful,
      emptyRecordCount,
      timerEvents,
      pauses: pausesFromTimer(timerEvents, sessionEnd),
      gaps: findGaps(useful, medianIntervalS),
      medianIntervalS,
      indicators: indicatorStats(useful),
      lapCount: (m.lapMesgs ?? []).length,
      localOffsetMin,
      omittedRecordFields: [...omitted].sort(),
      unknownFieldCount, developerFieldCount,
      warnings,
    },
  };
}
