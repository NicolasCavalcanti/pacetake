import { describe, expect, it } from 'vitest';
import { analyzeFit } from '../../core/fit';
import { makeActivityFit } from '../../core/__tests__/fixtures';
import { ENTRIES } from '../../i18n/entries';
import { STATUS_LABEL, type Clip } from '../model';
import { applyTypedTimes, emptyProject, initialDraft, needsFor, STEPS, untimedCause, type Drafts, type Project } from '../project';
import type { DeriveResult } from '../../core/engine';

const T0 = Date.parse('2026-11-28T14:41:29Z'); // 11:41:29 em São Paulo
const activity = () => { const r = analyzeFit(makeActivityFit({ seconds: 900 }), 'Zepp.fit', 'x'); if (!r.activity) throw new Error(); return r.activity; };
const base = (o: Partial<Clip> = {}): Clip => ({
  id: 'c1', name: 'clipe.mp4', mode: 'file', brand: 'other', ext: 'mp4', files: [], metaStatus: 'ok', confirmed: null, pending: null,
  editing: false, deltaOverride: null, allowPartial: false, signals: [], ...o,
});
const timed = (o: Partial<Clip> = {}): Clip => base({
  durationS: 60, confirmed: { startMs: T0 + 60_000, timeZone: 'America/Sao_Paulo', source: 'x', fields: { date: 'auto', time: 'auto', tz: 'auto' } }, ...o,
});
const project = (o: Partial<Project> = {}): Project => ({ ...emptyProject(), timeZone: 'America/Sao_Paulo', destination: 'insta360-app', activity: activity(), ...o });

describe('jornada em três etapas (RF-09)', () => {
  it('as etapas visíveis são adicionar, conferir e baixar', () => {
    expect([...STEPS]).toEqual(['Adicionar arquivos', 'Conferir sincronização', 'Baixar e usar']);
  });
  it('com horários completos e cobertura total, nada é pedido antes de baixar', () => {
    const p = project({ clips: [timed({ id: 'a' }), timed({ id: 'b', name: 'b.mp4', confirmed: { startMs: T0 + 300_000, timeZone: 'America/Sao_Paulo', source: 'x', fields: { date: 'auto', time: 'auto', tz: 'auto' } } })] });
    expect(needsFor(1, p)).toEqual([]);
    expect(needsFor(2, p)).toEqual([]);
  });
  it('corrigir um clipe não mexe nos arquivos nem nos ajustes dos outros', () => {
    const done = timed({ id: 'ok', deltaOverride: 3, result: { ok: true } as DeriveResult, resultKey: 'k' });
    const open = base({ id: 'x', name: 'x.mp4', metaStatus: 'failed', pending: { needs: ['date', 'time', 'tz', 'duration'], reason: '', review: false, source: 'Manual' } });
    const p = project({ clips: [done, open] });
    const d: Drafts = { x: { ...initialDraft(open), date: '28/11/2026', time: '11:50:00', tz: 'America/Sao_Paulo', dur: '30' } };
    const out = applyTypedTimes(p, d);
    expect(out.p.clips[0]).toBe(done);
    expect(out.p.clips[1].confirmed?.startMs).toBe(Date.parse('2026-11-28T14:50:00Z'));
  });
});

describe('problemas com causa, prioridade, clipe e ação (RF-10)', () => {
  it('sem metadado, formato não reconhecido, fuso ausente, cópia da galeria e origens divergentes têm causas próprias', () => {
    const noMeta = base({ metaStatus: 'failed', meta: { ok: false, bytesRead: 0, error: 'Estrutura MP4 não encontrada (moov ausente).' }, pending: { needs: ['date', 'time', 'tz', 'duration'], reason: '', review: false, source: 'Manual' } });
    expect(untimedCause(noMeta)).toEqual({ text: 'não foi possível ler os metadados deste arquivo (Estrutura MP4 não encontrada (moov ausente)). Informe data, horário, fuso e duração.', label: 'Informar o início' });
    const tzOnly = base({ durationS: 60, pending: { date: { y: 2026, mo: 11, d: 28 }, time: { h: 11, mi: 42, s: 0 }, needs: ['tz'], reason: '', review: false, source: 'Nome' } });
    expect(untimedCause(tzOnly)).toEqual({ text: 'falta só o fuso: data e horário foram lidos do arquivo.', label: 'Escolher o fuso' });
    const gallery = base({ name: '1000263193.mp4', durationS: 60, pending: { date: { y: 2026, mo: 12, d: 3 }, time: { h: 18, mi: 5, s: 12 }, needs: ['date', 'time', 'tz'], reason: '', review: true, source: 'x' } });
    expect(untimedCause(gallery).label).toBe('Conferir o início');
    expect(untimedCause(gallery).text).toMatch(/cópia sem o nome original/);
    const conflict = base({ durationS: 60, pending: { date: { y: 2026, mo: 11, d: 28 }, time: { h: 11, mi: 42, s: 0 }, needs: ['tz'], reason: '', review: true, source: 'x',
      alternatives: [{ from: 'name', date: { y: 2026, mo: 11, d: 28 }, time: { h: 11, mi: 42, s: 0 } }, { from: 'meta', date: { y: 2026, mo: 11, d: 28 }, time: { h: 14, mi: 42, s: 0 } }] } });
    expect(untimedCause(conflict)).toEqual({ text: 'o nome do arquivo e os metadados indicam inícios diferentes.', label: 'Escolher o início' });
    const noDur = base({ confirmed: timed().confirmed });
    expect(untimedCause(noDur)).toEqual({ text: 'falta a duração do vídeo.', label: 'Informar a duração' });
    expect(untimedCause(base({ metaStatus: 'reading' }))).toEqual({ text: 'lendo os metadados…' });
  });
  it('sem correspondência e cobertura parcial dizem a causa e trazem a ação; o que impede seguir vem primeiro', () => {
    const outside = timed({ id: 'out', name: 'fora.mp4', confirmed: { startMs: T0 + 86_400_000, timeZone: 'America/Sao_Paulo', source: 'x', fields: { date: 'auto', time: 'auto', tz: 'auto' } } });
    const partial = timed({ id: 'par', name: 'parcial.mp4', confirmed: { startMs: T0 - 10_000, timeZone: 'America/Sao_Paulo', source: 'x', fields: { date: 'auto', time: 'auto', tz: 'auto' } } });
    const only = needsFor(2, project({ clips: [outside, partial] }));
    expect(only.map((n) => [n.key, n.blocking])).toEqual([['none-out', true], ['partial-par', true]]);
    expect(only[0]).toMatchObject({ clip: 'fora.mp4', text: 'está fora do período da atividade.', action: { label: 'Revisar horário' } });
    expect(only[1]).toMatchObject({ clip: 'parcial.mp4', text: 'os primeiros 10 s estão sem dados.', action: { label: 'Gerar com os dados disponíveis' } });
    // com um clipe pronto, os outros deixam de impedir e dizem que ficam fora da geração
    const withReady = needsFor(2, project({ clips: [outside, partial, timed({ id: 'ok', name: 'ok.mp4' })] }));
    expect(withReady.every((n) => !n.blocking)).toBe(true);
    expect(withReady[0].text).toBe('está fora do período da atividade. Fica fora da geração.');
  });
  it('câmera que o editor talvez não abra aparece uma vez, com os clipes e a ação de trocar o destino', () => {
    const p = project({ clips: [timed({ id: 'a', name: 'DJI_A.MP4', brand: 'dji' }), timed({ id: 'b', name: 'DJI_B.MP4', brand: 'dji' })] });
    const n = needsFor(2, p);
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ blocking: false, clip: 'DJI_A.MP4, DJI_B.MP4', action: { run: { kind: 'dest' } } });
  });
  it('nenhum rótulo de sucesso diz "sincronizado" antes da confirmação no destino', () => {
    for (const l of Object.values(STATUS_LABEL)) expect(l).not.toMatch(/sincronizad/i);
    const labels = ENTRIES.filter(([pt]) => /^(Sincronizado|Sincronizada)/.test(pt));
    expect(labels).toEqual([]);
  });
});
