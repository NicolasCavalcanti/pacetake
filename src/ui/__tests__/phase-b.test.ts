import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { analyzeFit } from '../../core/fit';
import { makeActivityFit } from '../../core/__tests__/fixtures';
import { createProcessor } from '../../processor';
import { COMPAT, COMPAT_LABEL, statusIsJustified, testHomologates, type CompatEntry } from '../../core/compat';
import { DESTINATIONS, destinationById } from '../../core/destinations';
import { clipStatus, footageSignals, type Clip } from '../model';
import { coverageOf, emptyProject, needsFor, resultKey, type Project } from '../project';
import type { DeriveResult } from '../../core/engine';

const T0 = Date.parse('2026-11-28T14:41:29Z');
const fitBytes = makeActivityFit({ seconds: 600 });
const activity = () => { const r = analyzeFit(fitBytes, 'Zepp.fit', 'x'); if (!r.activity) throw new Error(); return r.activity; };
const timed = (o: Partial<Clip> = {}): Clip => ({
  id: 'c1', name: 'DJI_20261128114200_0001_D.MP4', mode: 'file', brand: 'dji', ext: 'mp4', files: [], metaStatus: 'ok', pending: null, editing: false,
  deltaOverride: null, allowPartial: false, signals: [], durationS: 60,
  confirmed: { startMs: T0 + 60_000, timeZone: 'America/Sao_Paulo', source: 'x', fields: { date: 'auto', time: 'auto', tz: 'auto' } }, ...o,
});
const project = (o: Partial<Project> = {}): Project => ({ ...emptyProject(), timeZone: 'America/Sao_Paulo', destination: 'mimo', activity: activity(), ...o });

describe('filmagem original por gravação (RF-05)', () => {
  it('sinais vêm dos metadados e do nome; sem sinal não há pergunta', () => {
    expect(footageSignals({ ok: true, bytesRead: 0, encoder: 'Lavf60.3.100', fps: 30 }, 'DJI_0001.MP4')).toHaveLength(1);
    expect(footageSignals({ ok: true, bytesRead: 0, fps: 120 }, 'DJI_0001.MP4')[0]).toMatch(/câmera lenta/);
    // vídeo exportado pelo Mimo: um aviso só, o específico (a exportação muda a hora; usar o clipe do álbum da câmera)
    const mimo = footageSignals({ ok: true, bytesRead: 0, fps: 60 }, 'dji_export_20261205_151902_1796500811977_editor.mp4');
    expect(mimo).toHaveLength(1);
    expect(mimo[0]).toMatch(/exportado pelo DJI Mimo.*álbum da câmera/);
    expect(footageSignals(undefined, 'passeio_editor.mp4')).toHaveLength(1);
    expect(footageSignals(undefined, 'DJI_20261205151902_0001_D.MP4')).toHaveLength(0);
    expect(footageSignals({ ok: true, bytesRead: 0, fps: 2 }, 'VID_1.mp4')[0]).toMatch(/timelapse/);
    expect(footageSignals(undefined, 'CapCut_20261128.mp4')).toHaveLength(1);
    expect(footageSignals({ ok: true, bytesRead: 0, encoder: 'DJI', fps: 30 }, 'DJI_20261128114200_0001_D.MP4')).toEqual([]);
  });
  it('só o clipe com sinais pede confirmação; os outros seguem', () => {
    const risky = timed({ id: 'r', name: 'r.mp4', signals: ['O vídeo indica reexportação por "Lavf". Use a filmagem original da câmera.'] });
    const ok = timed({ id: 'ok' });
    const p = project({ clips: [risky, ok] });
    expect(clipStatus(risky, coverageOf(p, risky), false, resultKey(p, risky))).toBe('filmagem-a-confirmar');
    expect(clipStatus(ok, coverageOf(p, ok), false, resultKey(p, ok))).toBe('pronto');
    const n = needsFor(2, p);
    expect(n.find((x) => x.key === 'footage-r')).toMatchObject({ blocking: false, action: { run: { kind: 'footage-ok', clipId: 'r' } } });
    expect(n.some((x) => x.key === 'footage-ok')).toBe(false);
    const confirmed = { ...risky, footageConfirmed: true };
    expect(clipStatus(confirmed, coverageOf(p, confirmed), false, resultKey(p, confirmed))).toBe('pronto');
  });
  it('CA-08: vídeo adicionado depois não herda a confirmação de outro arquivo', () => {
    const first = timed({ id: 'a', signals: ['x'], footageConfirmed: true });
    const added = timed({ id: 'b', name: 'b.mp4', signals: ['x'] }); // novo arquivo: começa sem confirmação
    const p = project({ clips: [first, added] });
    expect(clipStatus(added, coverageOf(p, added), false, resultKey(p, added))).toBe('filmagem-a-confirmar');
    // não há pergunta global: só o arquivo novo, com sinais, pede confirmação
    expect(needsFor(2, p).filter((x) => x.key.startsWith('footage')).map((x) => x.key)).toEqual(['footage-b']);
  });
});

describe('geração verificável (RF-06)', () => {
  it('CA-10: trocar origem, destino, início, duração, Δ, fuso ou parcial muda a versão do arquivo', () => {
    const c = timed();
    const p = project({ clips: [c] });
    const k = resultKey(p, c);
    const variants: [Project, Clip][] = [
      [{ ...p, destination: 'insta360-app' }, c],
      [{ ...p, globalDelta: 2 }, c],
      [p, { ...c, confirmed: { ...c.confirmed!, startMs: c.confirmed!.startMs + 1000 } }],
      [p, { ...c, confirmed: { ...c.confirmed!, timeZone: 'UTC' } }],
      [p, { ...c, durationS: 61 }],
      [p, { ...c, allowPartial: true }],
      [p, { ...c, deltaOverride: 3 }],
      [{ ...p, activity: { ...p.activity!, sha256: 'outro' } }, c],
    ];
    for (const [q, d] of variants) expect(resultKey(q, d)).not.toBe(k);
    // o arquivo e o retorno antigos deixam de ser atuais
    const res = { ok: true, coverage: coverageOf(p, c)! } as DeriveResult;
    const old = { ...c, result: res, resultKey: k!, feedback: { answer: 'worked' as const, key: k! } };
    const q = { ...p, destination: 'insta360-app' as const };
    expect(clipStatus(old, coverageOf(q, old), false, resultKey(q, old))).toBe('pronto');
    expect(old.feedback.key === resultKey(q, old)).toBe(false);
  });
  it('CA-16: falha num clipe não derruba os outros e vem com descrição', async () => {
    const msgs: { type: string; clipId?: string; result?: DeriveResult }[] = [];
    const proc = createProcessor((m) => msgs.push(m as never));
    await proc({ type: 'analyze', id: 1, bytes: fitBytes.slice().buffer as ArrayBuffer, name: 'Zepp.fit' });
    const job = (clipId: string, startMs: number) => ({ clipId, clipName: clipId, destination: 'mimo' as const, timeZone: 'UTC', allowPartial: false, timing: { startMs, durationS: 30, deltaS: 0 } });
    const bad = { ...job('ruim', T0), timing: undefined as never };
    await proc({ type: 'derive', id: 2, jobs: [job('a', T0 + 10_000), bad, job('b', T0 + 100_000)] });
    const derived = msgs.filter((m) => m.type === 'derived');
    expect(derived.map((m) => m.clipId)).toEqual(['a', 'ruim', 'b']);
    expect(derived[0].result!.ok).toBe(true);
    expect(derived[1].result!.ok).toBe(false);
    expect(derived[1].result!.failed).toBe(true);
    expect(derived[1].result!.blockedReason).toMatch(/Falha inesperada ao gerar este clipe/);
    expect(derived[2].result!.ok).toBe(true);
    expect(msgs[msgs.length - 1].type).toBe('done');
  });
});

describe('homologação por destino (RF-08)', () => {
  it('os três destinos têm linha própria na matriz', () => {
    expect(COMPAT.map((c) => c.destination).sort()).toEqual(DESTINATIONS.map((d) => d.id).sort());
  });
  it('nenhum destino aparece como homologado sem importação real e indicadores no início, meio e fim', () => {
    for (const e of COMPAT) expect(statusIsJustified(e)).toBe(true);
    const fake: CompatEntry = { destination: 'mimo', status: 'homologado', updated: '2026-12-04', summary: '', tests: [
      { date: '2026-12-04', appVersion: '0.4.0', import: 'aceito', outcome: 'ok' },
    ] };
    expect(statusIsJustified(fake)).toBe(false);
    fake.tests[0] = { ...fake.tests[0], editorVersion: '1.0', evidence: 'vídeo', indicators: { start: true, middle: true, end: false } };
    expect(statusIsJustified(fake)).toBe(false);
    fake.tests[0].indicators!.end = true;
    expect(testHomologates(fake.tests[0])).toBe(true);
  });
  it('a tabela de docs/HOMOLOGACAO.md bate com a matriz do app', () => {
    const doc = readFileSync(new URL('../../../docs/HOMOLOGACAO.md', import.meta.url), 'utf8');
    for (const e of COMPAT) {
      const row = `| ${destinationById(e.destination).label} | ${COMPAT_LABEL[e.status]} | ${e.updated} |`;
      expect(doc, row).toContain(row);
      // cada teste registrado no app aparece na tabela de testes
      for (const x of e.tests) expect(doc).toContain(`| ${x.date} | ${destinationById(e.destination).label} | ${x.appVersion} |`);
    }
  });
});
