import { describe, expect, it } from 'vitest';
import { analyzeFit } from '../../core/fit';
import { makeActivityFit } from '../../core/__tests__/fixtures';
import { resolveStart } from '../../core/startTime';
import { addDays, nearestInstant, resolveLocal } from '../../core/time';
import { computeCoverage, deriveFit } from '../../core/engine';
import type { Clip } from '../model';
import {
  applyDraft, applyResolution, applyZoneToPending, canRestore, coverageOf, deltaPhrase, effectiveDelta, emptyProject, eventDelta, initialDraft,
  resultKey, restoreExtracted, type Project,
} from '../project';
import { decimateMinMax, minMax } from '../spark';

const meta = (naive: number) => ({ ok: true, bytesRead: 0, durationS: 60, creationNaiveMs: naive });
const name = { y: 2026, mo: 11, d: 28, h: 12, mi: 30, s: 47 };
const bare = (o: Partial<Clip> = {}): Clip => ({
  id: 'c1', name: 'VID_20261128_123047_00_003.insv', mode: 'file', brand: 'insta360', ext: 'insv', files: [], metaStatus: 'ok',
  confirmed: null, pending: null, editing: false, deltaOverride: null, allowPartial: false, signals: [], durationS: 60, ...o,
});
const project = (o: Partial<Project> = {}): Project => ({ ...emptyProject(), timeZone: 'America/Sao_Paulo', ...o });

describe('origem do início do vídeo (RF-02)', () => {
  it('CA-03: metadado UTC + nome local resolve sem preencher nada; o fuso é marcado como deduzido', () => {
    const c = applyResolution(bare(), resolveStart(meta(Date.UTC(2026, 10, 28, 15, 30, 47)), name));
    expect(c.confirmed?.startMs).toBe(Date.parse('2026-11-28T15:30:47Z'));
    expect(c.confirmed?.timeZone).toBe('America/Sao_Paulo');
    expect(c.confirmed?.zoneInferred).toBe(true);
    expect(c.pending).toBeNull();
    expect(canRestore(c)).toBe(false);
  });
  it('CA-04: falta só o fuso → pede só o fuso, com data e HH:MM:SS preservados', () => {
    const c = applyResolution(bare(), resolveStart(meta(Date.UTC(2026, 10, 28, 12, 30, 47)), name));
    expect(c.pending?.needs).toEqual(['tz']);
    expect(c.pending?.time).toEqual({ h: 12, mi: 30, s: 47 });
    expect(c.pending?.review).toBe(false);
  });
  it('CA-05: creation_time e nome em conflito → a confirmar, com as duas origens e sem presumir nenhuma', () => {
    const c = applyResolution(bare(), resolveStart(meta(Date.UTC(2026, 10, 28, 12, 41, 3)), name));
    expect(c.confirmed).toBeNull();
    expect(c.pending?.review).toBe(true);
    expect(c.pending?.alternatives).toEqual([
      { from: 'name', date: { y: 2026, mo: 11, d: 28 }, time: { h: 12, mi: 30, s: 47 } },
      { from: 'meta', date: { y: 2026, mo: 11, d: 28 }, time: { h: 12, mi: 41, s: 3 } },
    ]);
  });
  it('correção manual não é sobrescrita e dá para voltar ao valor lido', () => {
    const read = applyResolution(bare(), resolveStart(meta(Date.UTC(2026, 10, 28, 15, 30, 47)), name));
    const r = applyDraft(read, { ...initialDraft(read), time: '12:31:00' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const edited = r.clip;
    expect(edited.confirmed?.fields.time).toBe('manual');
    expect(edited.auto?.kind).toBe('resolved'); // o valor lido continua guardado
    expect(canRestore(edited)).toBe(true);
    const back = restoreExtracted(edited);
    expect(back.confirmed?.startMs).toBe(Date.parse('2026-11-28T15:30:47Z'));
    expect(back.confirmed?.fields).toEqual({ date: 'auto', time: 'auto', tz: 'auto' });
    // o início (C) e o ajuste entre relógios (Δ) são campos diferentes: restaurar não mexe no Δ
    expect(back.deltaOverride).toBe(edited.deltaOverride);
  });
  it('voltar ao valor lido mantém o fuso escolhido quando só ele faltava', () => {
    const read = applyResolution(bare(), resolveStart(meta(Date.UTC(2026, 10, 28, 12, 30, 47)), name));
    const r = applyDraft(read, { ...initialDraft(read), time: '12:30:50', tz: 'America/Sao_Paulo', dur: '60' });
    if (!r.ok) throw new Error(r.error);
    const back = restoreExtracted(r.clip);
    expect(back.confirmed?.startMs).toBe(Date.parse('2026-11-28T15:30:47Z'));
    expect(back.confirmed?.fields).toEqual({ date: 'auto', time: 'auto', tz: 'manual' });
  });
});

describe('fusos, horário de verão e meia-noite (RF-03)', () => {
  const ny = 'America/New_York';
  it('converte para UTC com o deslocamento do dia', () => {
    expect(resolveLocal({ y: 2026, mo: 7, d: 1, h: 12, mi: 0, s: 0 }, ny)).toEqual({ kind: 'ok', instant: Date.parse('2026-07-01T16:00:00Z'), offsetMin: -240 });
    expect(resolveLocal({ y: 2026, mo: 11, d: 28, h: 11, mi: 41, s: 26 }, 'America/Sao_Paulo')).toMatchObject({ kind: 'ok', offsetMin: -180 });
  });
  it('horário que não existe (o relógio adianta) é apontado, não ajustado em silêncio', () => {
    expect(resolveLocal({ y: 2026, mo: 3, d: 8, h: 2, mi: 30, s: 0 }, ny)).toEqual({ kind: 'gap', offsetBeforeMin: -300, offsetAfterMin: -240 });
    expect(resolveLocal({ y: 2026, mo: 9, d: 6, h: 0, mi: 30, s: 0 }, 'America/Santiago').kind).toBe('gap'); // à meia-noite
    expect(resolveLocal({ y: 2026, mo: 3, d: 29, h: 1, mi: 30, s: 0 }, 'Europe/Lisbon').kind).toBe('gap');
  });
  it('horário repetido (o relógio atrasa) traz as duas ocorrências', () => {
    expect(resolveLocal({ y: 2026, mo: 11, d: 1, h: 1, mi: 30, s: 0 }, ny)).toEqual({
      kind: 'ambiguous', earlier: Date.parse('2026-11-01T05:30:00Z'), later: Date.parse('2026-11-01T06:30:00Z'), offsetEarlierMin: -240, offsetLaterMin: -300,
    });
  });
  it('CA-06: o formulário exige a escolha explícita e bloqueia horário inexistente', () => {
    const c = bare({ name: 'clip.mp4', pending: { needs: ['date', 'time', 'tz'], reason: '', review: false, source: 'Manual' } });
    const d = { ...initialDraft(c), date: '01/11/2026', time: '01:30:00', tz: ny, dur: '60' };
    const amb = applyDraft(c, d);
    expect(amb.ok).toBe(false);
    if (!amb.ok) { expect(amb.field).toBe('time'); expect(amb.error).toMatch(/duas vezes/); }
    const second = applyDraft(c, { ...d, occ: 'second' });
    expect(second.ok && second.clip.confirmed?.startMs).toBe(Date.parse('2026-11-01T06:30:00Z'));
    const first = applyDraft(c, { ...d, occ: 'first' });
    expect(first.ok && first.clip.confirmed?.startMs).toBe(Date.parse('2026-11-01T05:30:00Z'));
    // reabrir o formulário mantém a ocorrência escolhida
    if (second.ok) expect(initialDraft(second.clip).occ).toBe('second');
    const gap = applyDraft(c, { ...d, date: '08/03/2026', time: '02:30:00' });
    expect(gap.ok).toBe(false);
    if (!gap.ok) expect(gap.error).toMatch(/não existe/);
  });
  it('fuso em lote não escolhe sozinho um horário repetido: o clipe fica com o formulário aberto', () => {
    const c = bare({ id: 'x', pending: { date: { y: 2026, mo: 11, d: 1 }, time: { h: 1, mi: 30, s: 0 }, needs: ['tz'], reason: '', review: false, source: 'Metadados' } });
    const out = applyZoneToPending(project({ clips: [c] }), ny);
    expect(out.p.clips[0].confirmed).toBeNull();
    expect(out.drafts.x.tz).toBe(ny);
  });
  it('dias somados respeitam virada de mês e de ano', () => {
    expect(addDays({ y: 2026, mo: 12, d: 31 }, 1)).toEqual({ y: 2027, mo: 1, d: 1 });
    expect(addDays({ y: 2026, mo: 3, d: 1 }, -1)).toEqual({ y: 2026, mo: 2, d: 28 });
  });
  it('ajuste por acontecimento depois da meia-noite usa a data real de cada horário', () => {
    const C = Date.parse('2026-12-01T02:58:00Z'); // 30/11 23:58 em São Paulo
    const ev = eventDelta('00:00:05', '23:59:58', { startMs: C, durationS: 600 }, 'America/Sao_Paulo');
    expect(ev).toEqual({ deltaS: 7, cam: Date.parse('2026-12-01T03:00:05Z'), act: Date.parse('2026-12-01T02:59:58Z') });
    // os dois depois da meia-noite
    expect(eventDelta('00:03:00', '00:02:30', { startMs: C, durationS: 600 }, 'America/Sao_Paulo')?.deltaS).toBe(30);
    // câmera atrasada antes da meia-noite, relógio já no dia seguinte
    expect(eventDelta('23:59:50', '00:00:10', { startMs: C, durationS: 600 }, 'America/Sao_Paulo')?.deltaS).toBe(-20);
    expect(eventDelta('25:00:00', '00:00:10', { startMs: C, durationS: 600 }, 'America/Sao_Paulo')).toBeNull();
  });
  it('horário do acontecimento num dia de horário repetido cai na ocorrência mais próxima do clipe', () => {
    const C = Date.parse('2026-11-01T06:20:00Z'); // 01:20 (segunda ocorrência, UTC−5)
    expect(nearestInstant('01:25:00', ny, { from: C, to: C + 600_000 })).toBe(Date.parse('2026-11-01T06:25:00Z'));
  });
});

describe('linha do tempo e ajuste por clipe (RF-04)', () => {
  const act = (() => { const r = analyzeFit(makeActivityFit({ seconds: 600 }), 'Zepp.fit', 'x'); if (!r.activity) throw new Error(); return r.activity; })();
  const T0 = Date.parse('2026-11-28T14:41:29Z');
  const timed = (id: string, start: number, deltaOverride: number | null = null): Clip => bare({
    id, name: `${id}.mp4`, durationS: 60, deltaOverride,
    confirmed: { startMs: start, timeZone: 'America/Sao_Paulo', source: 'x', fields: { date: 'auto', time: 'auto', tz: 'auto' } },
  });
  it('CA-07: cobertura e geração usam o mesmo ajuste efetivo de cada clipe', () => {
    const p = project({ activity: act, destination: 'mimo', globalDelta: 5, clips: [timed('a', T0 + 100_000), timed('b', T0 + 200_000, -3)] });
    for (const c of p.clips) {
      const cov = coverageOf(p, c)!;
      expect(cov.window.start).toBe(c.confirmed!.startMs - effectiveDelta(p, c) * 1000);
      const r = deriveFit({ activity: act, clipName: c.name, timing: { startMs: c.confirmed!.startMs, durationS: 60, deltaS: effectiveDelta(p, c) }, destination: 'mimo', timeZone: 'UTC', allowPartial: false });
      expect(r.coverage).toEqual(cov);
    }
    expect(effectiveDelta(p, p.clips[1])).toBe(-3);
  });
  it('mudar o Δ recalcula a cobertura e torna o arquivo anterior histórico', () => {
    const c = timed('a', T0 + 100_000);
    const p1 = project({ activity: act, destination: 'mimo', globalDelta: 0, clips: [c] });
    const p2 = { ...p1, globalDelta: 4 };
    expect(resultKey(p1, c)).not.toBe(resultKey(p2, c));
    expect(computeCoverage(act, { startMs: c.confirmed!.startMs, durationS: 60, deltaS: 4 }).window.start).toBe(coverageOf(p2, c)!.window.start);
  });
  it('o sinal do ajuste em linguagem simples', () => {
    expect(deltaPhrase(3)).toBe('Câmera 3 s adiantada: quando o relógio da atividade marca 10:00:00, o vídeo mostra 10:00:03.');
    expect(deltaPhrase(-75)).toBe('Câmera 1 min 15 s atrasada: quando o relógio da atividade marca 10:00:00, o vídeo mostra 09:58:45.');
    expect(deltaPhrase(0)).toMatch(/nenhum ajuste/);
  });
});

describe('gráfico de atividades longas (RF-07)', () => {
  it('CA-11: 200 mil amostras sem spread, reduzidas a no máximo 2 por coluna, com mínimo, máximo e lacunas preservados', () => {
    const n = 200_000;
    const ts = new Float64Array(n), vs: (number | undefined)[] = new Array(n);
    for (let i = 0; i < n; i++) { ts[i] = i * 1000 + (i >= 150_000 ? 60_000 : 0); vs[i] = 3 + Math.sin(i / 50); }
    vs[1234] = 42; vs[99_999] = -7; vs[120_000] = undefined;
    expect(minMax(vs)).toEqual({ min: -7, max: 42 });
    const pts = decimateMinMax(ts, vs, ts[0], ts[n - 1] + 1000, 600, 5000);
    expect(pts.length).toBeLessThanOrEqual(2 * 600 + 4);
    expect(pts.some((p) => p.v === 42)).toBe(true);
    expect(pts.some((p) => p.v === -7)).toBe(true);
    expect(pts.filter((p) => p.brk).length).toBe(3); // início, valor ausente e a lacuna de 60 s
    for (let i = 1; i < pts.length; i++) expect(pts[i].t).toBeGreaterThan(pts[i - 1].t);
  });
});
