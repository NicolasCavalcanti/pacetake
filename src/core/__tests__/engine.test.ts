import { describe, expect, it } from 'vitest';
import { analyzeFit } from '../fit';
import { activityWindow, computeCoverage, deriveFit } from '../engine';
import { makeActivityFit, makeMp4 } from './fixtures';
import { readMp4Meta } from '../mp4';
import { groupFiles, isGalleryPickerName, parseCameraName, wallFromOriginalName } from '../naming';
import { wallClockToInstant, tzOffsetMinutes } from '../time';
import { CrcCalculator, Decoder, Stream } from '@garmin/fitsdk';
import { buildGpx } from '../gpx';

const T0 = Date.parse('2026-11-28T14:41:29Z');
const load = (o = {}) => {
  const r = analyzeFit(makeActivityFit(o), 'Zepp.fit', 'x');
  if (!r.activity) throw new Error(r.error?.message);
  return r.activity;
};
const decode = (b: Uint8Array) => new Decoder(Stream.fromByteArray(b)).read().messages as any;

describe('análise do FIT (RF02, CA10)', () => {
  it('lê o caso-base', () => {
    const a = load({ pauseAt: 600, pauseLen: 5 });
    expect(a.sessionStart).toBe(T0);
    expect(a.elapsedS).toBe(3910);
    expect(a.timerS).toBe(3905);
    expect(a.pauses).toEqual([{ start: T0 + 600000, end: T0 + 605000 }]);
    expect(a.localOffsetMin).toBe(-180);
    expect(a.indicators.map((i) => i.key)).toEqual(expect.arrayContaining(['position', 'speed', 'distance', 'heartRate']));
  });
  it('rejeita truncado, multissessão, tipo errado e não FIT', () => {
    const b = makeActivityFit({ seconds: 60 });
    expect(analyzeFit(b.slice(0, b.length - 40), 'a.fit', '').error?.kind).toBe('corrupt');
    expect(analyzeFit(makeActivityFit({ seconds: 60, sessions: 2 }), 'a.fit', '').error?.kind).toBe('unsupported');
    expect(analyzeFit(makeActivityFit({ seconds: 60, sport: 'swimming' }), 'a.fit', '').error?.kind).toBe('unsupported');
    expect(analyzeFit(new TextEncoder().encode('hello world, not a fit file'), 'a.txt', '').error?.kind).toBe('not-fit');
  });
});

describe('janela, cobertura e ajuste (RN03, RN06)', () => {
  const a = load({ pauseAt: 600, pauseLen: 5 });
  it('CA05: vídeo começa 3 s antes → parcial com dados a partir de 00:03', () => {
    const C = Date.parse('2026-11-28T14:41:26Z');
    const cov = computeCoverage(a, { startMs: C, durationS: 30 * 60 + 21, deltaS: 0 });
    expect(cov.status).toBe('partial');
    expect(cov.leadMissingS).toBe(3);
    expect(cov.trailMissingS).toBe(0);
    const r = deriveFit({ activity: a, clipName: 'DJI_0001.MP4', timing: { startMs: C, durationS: 1821, deltaS: 0 }, destination: 'mimo', timeZone: 'America/Sao_Paulo', allowPartial: false });
    expect(r.ok).toBe(false);
    const r2 = deriveFit({ activity: a, clipName: 'DJI_0001.MP4', timing: { startMs: C, durationS: 1821, deltaS: 0 }, destination: 'mimo', timeZone: 'America/Sao_Paulo', allowPartial: true });
    expect(r2.ok).toBe(true);
    expect(r2.fileName).toBe('DJI_0001_video_mimo_parcial.fit');
    const m = decode(r2.bytes!);
    expect(m.recordMesgs[0].timestamp.getTime() - C).toBe(3000); // não fabrica amostras antes de 00:03
    expect(m.sessionMesgs[0].startTime.getTime()).toBe(C);
    expect(m.sessionMesgs[0].totalElapsedTime).toBeCloseTo(1821);
  });
  it('CA01 + CA12: clipe coberto, só registros da janela, distância relativa, sem herdar resumos', () => {
    const C = T0 + 1000_000;
    const r = deriveFit({ activity: a, clipName: 'clip.mp4', timing: { startMs: C, durationS: 60, deltaS: 0 }, destination: 'insta360-app', timeZone: 'America/Sao_Paulo', allowPartial: false });
    expect(r.ok).toBe(true);
    const m = decode(r.bytes!);
    expect(m.recordMesgs.length).toBe(60); // fim exclusivo
    expect(m.recordMesgs[0].distance).toBe(0);
    expect(m.sessionMesgs[0].totalDistance).toBeCloseTo(59 * 3, 0);
    expect(m.sessionMesgs[0].totalCalories).toBeUndefined();
    expect(m.sessionMesgs[0].totalTimerTime).toBeCloseTo(60);
  });
  it('CA04: Δ positivo e negativo aplicados uma vez com sinal correto', () => {
    // mesmo acontecimento: atividade 10:00:00 → câmera 10:02:00 → Δ = +120
    const C = T0 + 2000_000;
    for (const delta of [120, -45]) {
      const r = deriveFit({ activity: a, clipName: 'c', timing: { startMs: C, durationS: 20, deltaS: delta }, destination: 'insta360-studio', timeZone: 'UTC', allowPartial: false });
      expect(r.ok).toBe(true);
      const w = activityWindow({ startMs: C, durationS: 20, deltaS: delta });
      expect(w.start).toBe(C - delta * 1000);
      const m = decode(r.bytes!);
      // primeira amostra original em w.start aparece em C
      expect(m.recordMesgs[0].timestamp.getTime()).toBe(C);
      // o valor de FC corresponde ao instante original t = C − Δ
      const iOrig = (w.start - T0) / 1000;
      expect(m.recordMesgs[0].heartRate).toBe(100 + (iOrig % 60));
    }
  });
  it('CA02: clipes contíguos não duplicam a amostra de fronteira', () => {
    const C1 = T0 + 100_000, C2 = C1 + 30_000;
    const r1 = deriveFit({ activity: a, clipName: 'a', timing: { startMs: C1, durationS: 30, deltaS: 0 }, destination: 'mimo', timeZone: 'UTC', allowPartial: false });
    const r2 = deriveFit({ activity: a, clipName: 'b', timing: { startMs: C2, durationS: 30, deltaS: 0 }, destination: 'mimo', timeZone: 'UTC', allowPartial: false });
    const t1 = decode(r1.bytes!).recordMesgs.map((x: any) => x.timestamp.getTime());
    const t2 = decode(r2.bytes!).recordMesgs.map((x: any) => x.timestamp.getTime());
    expect(t1.filter((t: number) => t2.includes(t))).toEqual([]);
    expect(t1.length + t2.length).toBe(60);
  });
  it('CA06: pausa dentro do clipe preserva posição e separa tempo ativo', () => {
    const C = T0 + 590_000;
    const r = deriveFit({ activity: a, clipName: 'p', timing: { startMs: C, durationS: 30, deltaS: 0 }, destination: 'mimo', timeZone: 'UTC', allowPartial: false });
    expect(r.coverage.pausesInside).toEqual([{ fromS: 10, toS: 15 }]);
    expect(r.activeS).toBe(25);
    const m = decode(r.bytes!);
    expect(m.sessionMesgs[0].totalElapsedTime).toBeCloseTo(30);
    expect(m.sessionMesgs[0].totalTimerTime).toBeCloseTo(25);
    expect(m.eventMesgs.some((e: any) => e.eventType === 'stopAll' && e.timestamp.getTime() === C + 10_000)).toBe(true);
  });
  it('pausa iniciada antes do clipe continua pausa dentro dele', () => {
    const C = T0 + 602_000;
    const r = deriveFit({ activity: a, clipName: 'p', timing: { startMs: C, durationS: 10, deltaS: 0 }, destination: 'mimo', timeZone: 'UTC', allowPartial: false });
    expect(r.activeS).toBe(7);
  });
  it('CA07: clipe fora da atividade é bloqueado', () => {
    const r = deriveFit({ activity: a, clipName: 'x', timing: { startMs: T0 - 3600_000, durationS: 60, deltaS: 0 }, destination: 'mimo', timeZone: 'UTC', allowPartial: true });
    expect(r.coverage.status).toBe('none');
    expect(r.ok).toBe(false);
  });
  it('CA17: bordas fracionárias não tornam o clipe parcial', () => {
    const cov = computeCoverage(a, { startMs: T0 + 3900_000, durationS: 10.6, deltaS: 0 });
    expect(cov.status).toBe('full');
  });
  it('RN08: distância que reinicia é omitida', () => {
    const b = load({ seconds: 300, distReset: 150 });
    const r = deriveFit({ activity: b, clipName: 'r', timing: { startMs: T0 + 100_000, durationS: 100, deltaS: 0 }, destination: 'mimo', timeZone: 'UTC', allowPartial: false });
    expect(r.distanceMode).toBe('omitida');
    expect(decode(r.bytes!).recordMesgs[0].distance).toBeUndefined();
  });
  it('intervalo sem amostras é diagnosticado e não preenchido', () => {
    const b = load({ seconds: 300, gapAt: 100, gapLen: 30 });
    const r = deriveFit({ activity: b, clipName: 'g', timing: { startMs: T0 + 90_000, durationS: 60, deltaS: 0 }, destination: 'mimo', timeZone: 'UTC', allowPartial: false });
    expect(r.coverage.gapsInside.length).toBe(1);
    expect(r.recordCount).toBe(30);
  });
  it('RNF06: determinismo', () => {
    const inp = { activity: a, clipName: 'd', timing: { startMs: T0 + 50_000, durationS: 40, deltaS: 3 }, destination: 'mimo' as const, timeZone: 'America/Sao_Paulo', allowPartial: false };
    expect(deriveFit(inp).bytes).toEqual(deriveFit(inp).bytes);
  });
  it('sem eventos de temporizador: não substitui tempo ativo por decorrido', () => {
    const b = load({ seconds: 300, noTimer: true });
    const r = deriveFit({ activity: b, clipName: 'n', timing: { startMs: T0 + 10_000, durationS: 60, deltaS: 0 }, destination: 'mimo', timeZone: 'UTC', allowPartial: false });
    expect(r.ok).toBe(true);
    expect(decode(r.bytes!).sessionMesgs[0].totalTimerTime).toBeUndefined();
  });
});

describe('metadados MP4/INSV (RF03)', () => {
  const blob = (b: Uint8Array) => new Blob([b as BlobPart]);
  it('lê duração, criação, codec e fps, com moov no fim, sem ler o mdat', async () => {
    const C = Date.parse('2026-11-28T11:41:26Z');
    const b = makeMp4({ creationUtcMs: C, durationS: 1821.5, mdatBytes: 2_000_000, moovAtEnd: true });
    const m = await readMp4Meta(blob(b));
    expect(m.ok).toBe(true);
    expect(m.durationS).toBeCloseTo(1821.5);
    expect(m.creationNaiveMs).toBe(C);
    expect(m.videoCodec).toBe('hvc1');
    expect(m.width).toBe(3840);
    expect(m.fps).toBeCloseTo(30, 0);
    expect(m.bytesRead).toBeLessThan(10_000);
  });
  it('informa falha em arquivo que não é MP4', async () => {
    const m = await readMp4Meta(blob(new TextEncoder().encode('xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx')));
    expect(m.ok).toBe(false);
  });
});

describe('agrupamento de arquivos (Insta360/DJI)', () => {
  it('lentes e prévias acompanham o principal', () => {
    const names = ['VID_20261128_114126_10_001.insv', 'LRV_20261128_114126_01_001.lrv', 'VID_20261128_114126_00_001.insv', 'VID_20261128_120000_00_002.insv',
      'DJI_20261128114126_0001_D.MP4', 'DJI_20261128114126_0001_D.LRF', 'DJI_20261128121000_0002_D.MP4'];
    const g = groupFiles(names, (n) => n);
    expect(g.length).toBe(4);
    const ins = g.find((x) => x.key.includes('114126_001'))!;
    expect(ins.primary.item).toBe('VID_20261128_114126_00_001.insv');
    expect(ins.companions.map((c) => c.parsed.role).sort()).toEqual(['lente-secundaria', 'previa']);
    const dji = g.find((x) => x.key === 'dji:20261128114126_0001')!;
    expect(dji.primary.item).toBe('DJI_20261128114126_0001_D.MP4');
    expect(parseCameraName('VID_20261128_114126_00_001.insv').wall).toEqual({ y: 2026, mo: 11, d: 28, h: 11, mi: 41, s: 26 });
  });
});

describe('fusos (RN02)', () => {
  it('converte horário de parede em São Paulo para UTC', () => {
    expect(wallClockToInstant({ y: 2026, mo: 11, d: 28, h: 11, mi: 41, s: 26 }, 'America/Sao_Paulo')).toBe(Date.parse('2026-11-28T14:41:26Z'));
    expect(tzOffsetMinutes('Europe/Lisbon', Date.parse('2026-07-01T12:00:00Z'))).toBe(60);
  });
});

import { sha256Js } from '../sha256';
import { createHash } from 'node:crypto';
describe('sha256 JS', () => {
  it('confere com node:crypto', () => {
    for (const n of [0, 3, 55, 56, 64, 1000]) {
      const b = new Uint8Array(n).map((_, i) => (i * 7) & 255);
      expect(sha256Js(b)).toBe(createHash('sha256').update(b).digest('hex'));
    }
  });
});

import { resolveStart, parseDateBR, parseTimeHMS } from '../startTime';
describe('início original do vídeo (RF05 v1.2)', () => {
  const meta = (naive: number) => ({ ok: true, bytesRead: 0, durationS: 60, creationNaiveMs: naive });
  const w = { y: 2026, mo: 11, d: 28, h: 11, mi: 41, s: 26 };
  it('CA25: metadado UTC + nome local resolve sozinho, com fuso', () => {
    const r = resolveStart(meta(Date.UTC(2026, 10, 28, 14, 41, 26)), w);
    expect(r.kind).toBe('resolved');
    if (r.kind === 'resolved') { expect(r.instant).toBe(Date.parse('2026-11-28T14:41:26Z')); expect(r.timeZone).toBe('America/Sao_Paulo'); }
  });
  it('CA27: metadado igual ao nome pede só o fuso, preservando data e hora', () => {
    const r = resolveStart(meta(Date.UTC(2026, 10, 28, 11, 41, 26)), w);
    expect(r.kind).toBe('partial');
    if (r.kind === 'partial') { expect(r.needs).toEqual(['tz']); expect(r.time).toEqual({ h: 11, mi: 41, s: 26 }); expect(r.date).toEqual({ y: 2026, mo: 11, d: 28 }); }
  });
  it('CA26: sem metadado nem nome pede data, hora e fuso', () => {
    const r = resolveStart(undefined, undefined);
    expect(r.kind === 'partial' && r.needs).toEqual(['date', 'time', 'tz']);
  });
  it('arquivo sem nome original da câmera (cópia da galeria) vira sugestão a conferir, não "só o fuso"', () => {
    const r = resolveStart(meta(Date.UTC(2026, 11, 3, 18, 5, 12)), undefined);
    expect(r.kind).toBe('partial');
    if (r.kind === 'partial') {
      expect(r.review).toBe(true);
      expect(r.needs).toEqual(['date', 'time', 'tz']);
      expect(r.date).toEqual({ y: 2026, mo: 12, d: 3 });
      expect(r.reason).toMatch(/app da câmera/);
    }
  });
  it('divergência entre metadado e nome exige revisão', () => {
    const r = resolveStart(meta(Date.UTC(2026, 10, 28, 11, 52, 3)), w);
    expect(r.kind === 'partial' && r.review).toBe(true);
  });
  it('CA28: validação de data e hora', () => {
    expect(parseDateBR('31/02/2026')).toBeNull();
    expect(parseDateBR('28/11/2026')).toEqual({ y: 2026, mo: 11, d: 28 });
    expect(parseTimeHMS('11:41')).toBeNull();
    expect(parseTimeHMS('24:00:00')).toBeNull();
    expect(parseTimeHMS('11:41:26')).toEqual({ h: 11, mi: 41, s: 26 });
  });
  it('CA30: clipe que atravessa a meia-noite', () => {
    const start = wallClockToInstant({ y: 2026, mo: 11, d: 28, h: 23, mi: 59, s: 30 }, 'America/Sao_Paulo');
    expect(new Date(start + 90_000).toISOString()).toBe('2026-11-29T03:01:00.000Z');
  });
});

describe('compatibilidade do FIT gerado com leitores de terceiros (Insta360)', () => {
  const a = load({ seconds: 300 });
  const inp = { activity: a, clipName: 'VID_20261128_114200_00_001.insv', timing: { startMs: T0 + 60_000, durationS: 30, deltaS: 2 }, destination: 'insta360-app' as const, timeZone: 'America/Sao_Paulo', allowPartial: false };
  const r = deriveFit(inp);
  const b = r.bytes!;
  it('cabeçalho no padrão: 14 bytes, protocolo 1.0, CRC do cabeçalho e do arquivo válidos', () => {
    expect(r.ok).toBe(true);
    expect(b[0]).toBe(14);
    expect(b[1]).toBe(0x10);
    expect(String.fromCharCode(b[8], b[9], b[10], b[11])).toBe('.FIT');
    expect(CrcCalculator.calculateCRC(b, 0, 12)).toBe(b[12] | (b[13] << 8));
    expect(CrcCalculator.calculateCRC(b, 0, b.length)).toBe(0); // CRC do arquivo inclui os 2 bytes finais
    expect(r.checks.find((k) => k.id === 'cabecalho')?.ok).toBe(true);
  });
  it('grava velocidade e altitude também nos campos antigos, e identificação própria com número de série', () => {
    const m = decode(b);
    const rec = m.recordMesgs[0];
    expect(rec.altitude).toBeCloseTo(50, 1);
    expect(rec.enhancedAltitude).toBeCloseTo(50, 1);
    expect(rec.speed).toBeCloseTo(3, 3);
    expect(rec.enhancedSpeed).toBeCloseTo(3, 3);
    expect(m.sessionMesgs[0].maxSpeed).toBeCloseTo(3, 3);
    const fid = m.fileIdMesgs[0];
    expect(fid.manufacturer).toBe('development');
    expect(fid.productName).toBe('PaceTake');
    expect(fid.serialNumber).toBeGreaterThan(0);
    expect(deriveFit({ ...inp, timing: { ...inp.timing, deltaS: 3 } }).bytes).not.toEqual(b);
  });
  it('gera GPX alternativo para Insta360 com os mesmos horários do FIT', () => {
    expect(r.gpx?.fileName).toBe('VID_20261128_114200_00_001_video_insta360app.gpx');
    const xml = r.gpx!.xml;
    const pts = [...xml.matchAll(/<trkpt lat="([-\d.]+)" lon="([-\d.]+)">(.*?)<\/trkpt>/g)];
    expect(pts.length).toBe(r.recordCount);
    expect(r.gpx!.pointCount).toBe(pts.length);
    const fitTimes = decode(b).recordMesgs.map((x: any) => (x.timestamp as Date).toISOString().replace('.000Z', 'Z'));
    expect(pts.map((p) => /<time>(.*?)<\/time>/.exec(p[3])![1])).toEqual(fitTimes);
    // posição em graus a partir de semicírculos, sem alterar o ponto
    const s0 = a.records.find((s) => s.t === T0 + 60_000 - 2000)!;
    expect(Number(pts[0][1])).toBeCloseTo(s0.lat! * 180 / 2 ** 31, 6);
    expect(Number(pts[0][2])).toBeCloseTo(s0.lon! * 180 / 2 ** 31, 6);
    expect(pts[0][3]).toMatch(/^<ele>50\.0<\/ele><time>[^<]+<\/time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>\d+<\/gpxtpx:hr><gpxtpx:cad>85<\/gpxtpx:cad><\/gpxtpx:TrackPointExtension><\/extensions>$/);
    expect(xml).toContain('<type>running</type>');
    expect(r.gpx!.fields).toEqual(['ele', 'hr', 'cad']);
  });
  it('DJI Mimo não recebe GPX; atividade sem GPS também não', () => {
    expect(deriveFit({ ...inp, destination: 'mimo' }).gpx).toBeUndefined();
    const noGps = { ...a, records: a.records.map(({ lat: _lat, lon: _lon, ...s }) => s) };
    const g = deriveFit({ ...inp, activity: noGps });
    expect(g.ok).toBe(true);
    expect(g.gpx).toBeUndefined();
  });
  it('escapa caracteres especiais no GPX', () => {
    const g = buildGpx({ name: 'a<b>&"c"', creator: 'PaceTake', description: 'x & y', startMs: T0, deltaMs: 0, samples: [{ t: T0, lat: 0, lon: 0 }] })!;
    expect(g.xml).toContain('<name>a&lt;b&gt;&amp;&quot;c&quot;</name>');
    expect(g.xml).toContain('<desc>x &amp; y</desc>');
    expect(g.xml).toContain('<trkpt lat="0.0000000" lon="0.0000000"><time>2026-11-28T14:41:29Z</time></trkpt>');
  });
});

describe('nome original colado pela pessoa (segundos do início)', () => {
  it('lê data e hora com segundos de nomes Insta360 e DJI, com ou sem extensão e espaços', () => {
    expect(wallFromOriginalName('VID_20261128_123047_00_003.insv')?.wall).toEqual({ y: 2026, mo: 11, d: 28, h: 12, mi: 30, s: 47 });
    expect(wallFromOriginalName('  PRO_VID_20261128_123047_00_003  ')?.brand).toBe('insta360');
    expect(wallFromOriginalName('VID_20261128_123047')?.wall.s).toBe(47);
    expect(wallFromOriginalName('DJI_20261128114126_0001_D.MP4')?.wall).toEqual({ y: 2026, mo: 11, d: 28, h: 11, mi: 41, s: 26 });
    expect(wallFromOriginalName('1000263193.mp4')).toBeUndefined();
    expect(wallFromOriginalName('VID_20261328_123047')).toBeUndefined();
  });
  it('o início com segundos é o que faz o arquivo cobrir o vídeo', () => {
    const w = wallFromOriginalName('VID_20261128_123047_00_003.insv')!.wall;
    expect(wallClockToInstant(w, 'America/Sao_Paulo')).toBe(Date.parse('2026-11-28T15:30:47Z'));
    // digitar só hora e minuto (12:30:00) deixa um vídeo de 23 s sem nenhum segundo em comum com o arquivo
    const typed = wallClockToInstant({ ...w, s: 0 }, 'America/Sao_Paulo');
    expect(typed + 23_000).toBeLessThan(Date.parse('2026-11-28T15:30:47Z'));
  });
  it('reconhece o nome numérico que a galeria do Android entrega', () => {
    expect(isGalleryPickerName('1000263193.mp4')).toBe(true);
    expect(isGalleryPickerName('1000263193')).toBe(true);
    expect(isGalleryPickerName('VID_20261128_123047_00_003.insv')).toBe(false);
    expect(isGalleryPickerName('20261128_120000.mp4')).toBe(false);
  });
});
