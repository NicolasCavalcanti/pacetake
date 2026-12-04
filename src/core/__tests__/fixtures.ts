import { Encoder, Profile } from '@garmin/fitsdk';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const writeMsg = (enc: Encoder, num: number, mesg: Record<string, unknown>) => (enc as any).onMesg(num, mesg);

export interface FixtureOpts {
  start?: string; seconds?: number; pauseAt?: number; pauseLen?: number; sport?: string;
  sessions?: number; distReset?: number; noTimer?: boolean; gapAt?: number; gapLen?: number;
  /** primeiros N segundos com registros só de horário, sem medições */
  emptyLead?: number;
  /** frequência cardíaca ausente a partir deste segundo, por hrDropLen s (padrão 60) */
  hrDropAt?: number; hrDropLen?: number;
  /** gravação inteligente: um registro a cada N segundos */
  every?: number;
}

/** FIT de atividade sintético, 1 Hz, semelhante ao caso-base (Zepp, 28/11/2026 14:41:29Z). */
export function makeActivityFit(o: FixtureOpts = {}): Uint8Array {
  const start = new Date(o.start ?? '2026-11-28T14:41:29Z').getTime();
  const seconds = o.seconds ?? 3910;
  const e = new Encoder();
  const d = (t: number) => new Date(t);
  writeMsg(e, Profile.MesgNum.FILE_ID, { type: 'activity', manufacturer: 'development', product: 1, timeCreated: d(start), serialNumber: 42 });
  if (!o.noTimer) writeMsg(e, Profile.MesgNum.EVENT, { timestamp: d(start), event: 'timer', eventType: 'start' });
  let dist = 0;
  for (let i = 0; i <= seconds; i++) {
    const t = start + i * 1000;
    if (o.pauseAt !== undefined && i === o.pauseAt && !o.noTimer) writeMsg(e, Profile.MesgNum.EVENT, { timestamp: d(t), event: 'timer', eventType: 'stopAll' });
    if (o.pauseAt !== undefined && i === o.pauseAt + (o.pauseLen ?? 5) && !o.noTimer) writeMsg(e, Profile.MesgNum.EVENT, { timestamp: d(t), event: 'timer', eventType: 'start' });
    if (o.gapAt !== undefined && i >= o.gapAt && i < o.gapAt + (o.gapLen ?? 30)) continue;
    if (o.emptyLead !== undefined && i < o.emptyLead) { writeMsg(e, Profile.MesgNum.RECORD, { timestamp: d(t) }); continue; }
    const paused = o.pauseAt !== undefined && i >= o.pauseAt && i < o.pauseAt + (o.pauseLen ?? 5);
    if (!paused) dist += 3;
    if (o.distReset !== undefined && i === o.distReset) dist = 0;
    if (o.every && i % o.every !== 0 && i !== seconds) continue;
    const rec: Record<string, unknown> = {
      timestamp: d(t), distance: dist, enhancedSpeed: paused ? 0 : 3,
      positionLat: 100000000 + i * 100, positionLong: -500000000 - i * 100, enhancedAltitude: 50, cadence: 85,
    };
    const hrOff = o.hrDropAt !== undefined && i >= o.hrDropAt && i < o.hrDropAt + (o.hrDropLen ?? 60);
    if (!hrOff) rec.heartRate = 100 + (i % 60);
    writeMsg(e, Profile.MesgNum.RECORD, rec);
  }
  const end = start + seconds * 1000;
  if (!o.noTimer) writeMsg(e, Profile.MesgNum.EVENT, { timestamp: d(end), event: 'timer', eventType: 'stopAll' });
  const pause = o.pauseAt !== undefined ? (o.pauseLen ?? 5) : 0;
  writeMsg(e, Profile.MesgNum.LAP, { timestamp: d(end), startTime: d(start), totalElapsedTime: seconds, totalTimerTime: seconds - pause, event: 'lap', eventType: 'stop' });
  for (let s = 0; s < (o.sessions ?? 1); s++) {
    writeMsg(e, Profile.MesgNum.SESSION, {
      timestamp: d(end), startTime: d(start), totalElapsedTime: seconds, totalTimerTime: seconds - pause, totalDistance: dist,
      sport: o.sport ?? 'running', subSport: 'generic', event: 'session', eventType: 'stop', firstLapIndex: 0, numLaps: 1, totalCalories: 700,
    });
  }
  writeMsg(e, Profile.MesgNum.ACTIVITY, { timestamp: d(end), numSessions: o.sessions ?? 1, totalTimerTime: seconds - pause, type: 'manual', event: 'activity', eventType: 'stop', localTimestamp: Math.floor((end - 3 * 3600e3 - 631065600000) / 1000) });
  return e.close();
}

/** MP4 mínimo (ftyp + moov com mvhd/trak de vídeo), sem mdat real. */
export function makeMp4({ creationUtcMs, durationS, timescale = 1000, codec = 'hvc1', fps = 30, mdatBytes = 1024, moovAtEnd = false }:
  { creationUtcMs: number; durationS: number; timescale?: number; codec?: string; fps?: number; mdatBytes?: number; moovAtEnd?: boolean }): Uint8Array {
  const enc = (s: string) => [...s].map((c) => c.charCodeAt(0));
  const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const box = (type: string, body: number[]) => [...u32(8 + body.length), ...enc(type), ...body];
  const creation = Math.floor(creationUtcMs / 1000) + 2082844800;
  const dur = Math.round(durationS * timescale);
  const mvhd = box('mvhd', [0, 0, 0, 0, ...u32(creation), ...u32(creation), ...u32(timescale), ...u32(dur), ...new Array(80).fill(0)]);
  const tkhd = box('tkhd', [0, 0, 0, 7, ...u32(creation), ...u32(creation), ...u32(1), ...u32(0), ...u32(dur), ...new Array(52).fill(0), ...u32(3840 * 65536), ...u32(2160 * 65536)]);
  const vts = 90000;
  const mdhd = box('mdhd', [0, 0, 0, 0, ...u32(creation), ...u32(creation), ...u32(vts), ...u32(Math.round(durationS * vts)), 0, 0, 0, 0]);
  const hdlr = box('hdlr', [0, 0, 0, 0, ...u32(0), ...enc('vide'), ...new Array(12).fill(0), 0]);
  const stsd = box('stsd', [0, 0, 0, 0, ...u32(1), ...u32(16), ...enc(codec), 0, 0, 0, 0]);
  const frames = Math.round(durationS * fps);
  const stts = box('stts', [0, 0, 0, 0, ...u32(1), ...u32(frames), ...u32(Math.round(vts / fps))]);
  const stbl = box('stbl', [...stsd, ...stts]);
  const minf = box('minf', stbl);
  const mdia = box('mdia', [...mdhd, ...hdlr, ...minf]);
  const trak = box('trak', [...tkhd, ...mdia]);
  const moov = box('moov', [...mvhd, ...trak]);
  const ftyp = box('ftyp', [...enc('isom'), 0, 0, 2, 0, ...enc('isom')]);
  const mdat = box('mdat', new Array(mdatBytes).fill(0));
  return new Uint8Array(moovAtEnd ? [...ftyp, ...mdat, ...moov] : [...ftyp, ...moov, ...mdat]);
}
