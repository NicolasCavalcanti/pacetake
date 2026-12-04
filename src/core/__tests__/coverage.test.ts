import { describe, expect, it } from 'vitest';
import { Decoder, Stream } from '@garmin/fitsdk';
import { analyzeFit } from '../fit';
import { computeCoverage, deriveFit, type DeriveInput } from '../engine';
import { makeActivityFit, type FixtureOpts } from './fixtures';

const T0 = Date.parse('2026-11-28T14:41:29Z');
const load = (o: FixtureOpts = {}) => {
  const r = analyzeFit(makeActivityFit(o), 'Zepp.fit', 'x');
  if (!r.activity) throw new Error(r.error?.message);
  return r.activity;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const decode = (b: Uint8Array) => new Decoder(Stream.fromByteArray(b)).read().messages as any;
const input = (activity: ReturnType<typeof load>, startMs: number, durationS: number, deltaS = 0): DeriveInput =>
  ({ activity, clipName: 'clip.mp4', timing: { startMs, durationS, deltaS }, destination: 'mimo', timeZone: 'UTC', allowPartial: true });

describe('cobertura pelas medições reais (RF-01)', () => {
  it('CA-02: registros só com horário não antecipam a cobertura', () => {
    const a = load({ seconds: 600, emptyLead: 10 });
    expect(a.sessionStart).toBe(T0);
    expect(a.periodStart).toBe(T0 + 10_000);
    expect(a.emptyRecordCount).toBe(10);
    expect(a.records.every((r) => r.hr !== undefined)).toBe(true);
    expect(a.warnings.some((w) => w.includes('10 registro(s) só com horário'))).toBe(true);
    // clipe a partir do início da sessão: antes, os registros vazios davam cobertura "completa"
    const cov = computeCoverage(a, { startMs: T0, durationS: 60, deltaS: 0 });
    expect(cov.status).toBe('partial');
    expect(cov.leadMissingS).toBe(10);
  });

  it('CA-01: clipe 3 s antes da primeira amostra útil → parcial a partir de 00:03, sem deslocar nem inventar', () => {
    const a = load({ seconds: 600, emptyLead: 10 });
    const C = T0 + 7_000;
    const cov = computeCoverage(a, { startMs: C, durationS: 60, deltaS: 0 });
    expect(cov.status).toBe('partial');
    expect(cov.coveredFromS).toBe(3);
    expect(cov.firstSampleS).toBe(3);
    const blocked = deriveFit({ ...input(a, C, 60), allowPartial: false });
    expect(blocked.ok).toBe(false);
    const r = deriveFit(input(a, C, 60));
    expect(r.ok).toBe(true);
    const m = decode(r.bytes!);
    expect(m.recordMesgs[0].timestamp.getTime() - C).toBe(3000);
    expect(m.recordMesgs.length).toBe(57);
    expect(m.sessionMesgs[0].startTime.getTime()).toBe(C); // o relógio não é deslocado
    expect(r.checks.find((c) => c.id === 'previa')?.ok).toBe(true);
    expect(r.checks.find((c) => c.id === 'previa-fim')?.ok).toBe(true);
  });

  it('lacuna interna e indicador ausente aparecem por trecho do clipe', () => {
    const a = load({ seconds: 600, gapAt: 200, gapLen: 30, hrDropAt: 100, hrDropLen: 60 });
    const C = T0 + 80_000;
    const cov = computeCoverage(a, { startMs: C, durationS: 200, deltaS: 0 });
    expect(cov.status).toBe('full');
    // lacuna geral: registros 199 e 230 → 00:119–00:150
    expect(cov.gapsInside).toEqual([{ fromS: 119, toS: 150 }]);
    const hr = cov.indicators.find((i) => i.key === 'heartRate')!;
    // FC some de 100 a 159 s: última amostra em 99, volta em 160 → 00:19–01:20 do clipe
    expect(hr.missing).toEqual([{ fromS: 19, toS: 80 }]);
    for (const i of cov.indicators.filter((x) => x.key !== 'heartRate')) expect(i.missing).toEqual([]);
    // clipe inteiro sem FC: indicador listado como ausente, cobertura geral continua completa
    const cov2 = computeCoverage(a, { startMs: T0 + 110_000, durationS: 30, deltaS: 0 });
    expect(cov2.status).toBe('full');
    expect(cov2.absent).toEqual(['heartRate']);
  });

  it('clipe que começa dentro de uma lacuna: parcial até a volta dos dados, e o arquivo confere com a prévia', () => {
    const a = load({ seconds: 600, gapAt: 200, gapLen: 30 });
    const C = T0 + 210_000;
    const cov = computeCoverage(a, { startMs: C, durationS: 60, deltaS: 0 });
    expect(cov.status).toBe('partial');
    expect(cov.leadMissingS).toBe(20);
    expect(cov.gapsInside).toEqual([]);
    const r = deriveFit(input(a, C, 60));
    expect(r.ok).toBe(true);
    expect(decode(r.bytes!).recordMesgs[0].timestamp.getTime() - C).toBe(20_000);
  });

  it('clipe inteiro dentro de uma lacuna: sem medições no trecho (não "fora da atividade")', () => {
    const a = load({ seconds: 600, gapAt: 200, gapLen: 60 });
    const inGap = computeCoverage(a, { startMs: T0 + 215_000, durationS: 20, deltaS: 0 });
    expect(inGap.status).toBe('none');
    expect(inGap.noneReason).toBe('nodata');
    const outside = computeCoverage(a, { startMs: T0 - 3600_000, durationS: 20, deltaS: 0 });
    expect(outside.noneReason).toBe('outside');
  });

  it('gravação inteligente (a cada 4 s) no meio da atividade continua completa', () => {
    const a = load({ seconds: 600, every: 4 });
    expect(a.medianIntervalS).toBe(4);
    expect(a.gaps).toEqual([]);
    const C = T0 + 101_000; // entre duas amostras
    const cov = computeCoverage(a, { startMs: C, durationS: 30, deltaS: 0 });
    expect(cov.status).toBe('full');
    const r = deriveFit(input(a, C, 30));
    expect(r.ok).toBe(true);
    expect(r.checks.every((c) => c.ok)).toBe(true);
  });

  it('cobertura mostrada e primeira/última amostra do FIT gerado conferem em qualquer posição', () => {
    const acts = [
      load({ seconds: 900, emptyLead: 12, gapAt: 300, gapLen: 40, pauseAt: 500, pauseLen: 20, hrDropAt: 650, hrDropLen: 90 }),
      load({ seconds: 900, every: 3, gapAt: 400, gapLen: 50 }),
    ];
    let rnd = 7;
    const next = () => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd / 2147483648; };
    let checked = 0;
    for (const a of acts) {
      for (let k = 0; k < 60; k++) {
        const start = T0 + Math.round((next() * 1000 - 60) * 1000);
        const dur = 5 + Math.round(next() * 200);
        const delta = Math.round((next() - 0.5) * 20);
        const r = deriveFit(input(a, start, dur, delta));
        if (r.coverage.status === 'none') continue;
        checked++;
        expect(r.checks.filter((c) => !c.ok)).toEqual([]);
        const recs = decode(r.bytes!).recordMesgs;
        const first = (recs[0].timestamp.getTime() - start) / 1000, last = (recs[recs.length - 1].timestamp.getTime() - start) / 1000;
        expect(Math.abs(first - r.coverage.firstSampleS)).toBeLessThanOrEqual(1);
        expect(Math.abs(last - r.coverage.lastSampleS)).toBeLessThanOrEqual(1);
        if (r.coverage.leadMissingS > 0) expect(Math.abs(first - r.coverage.coveredFromS)).toBeLessThanOrEqual(1);
        if (r.coverage.trailMissingS > 0) expect(last).toBeLessThanOrEqual(r.coverage.coveredToS);
        expect(r.coverage.status === 'full').toBe(r.coverage.leadMissingS === 0 && r.coverage.trailMissingS === 0);
      }
    }
    expect(checked).toBeGreaterThan(60);
  });
});
