import { describe, expect, it } from 'vitest';
import { analyzeFit } from '../../core/fit';
import { makeActivityFit } from '../../core/__tests__/fixtures';
import type { Clip } from '../model';
import { applyTypedTimes, applyZoneToPending, emptyProject, initialDraft, isBlocked, needsFor, pendingText, reachableStep, type Drafts, type Project } from '../project';

const T0 = Date.parse('2026-11-28T14:41:29Z'); // 11:41:29 em São Paulo
const activity = () => {
  const r = analyzeFit(makeActivityFit({}), 'Zepp.fit', 'x');
  if (!r.activity) throw new Error(r.error?.message);
  return r.activity;
};
const clip = (o: Partial<Clip> = {}): Clip => ({
  id: 'c1', name: 'clipe_celular.mp4', mode: 'file', brand: 'other', ext: 'mp4', files: [], metaStatus: 'failed',
  confirmed: null, editing: false, deltaOverride: null, allowPartial: false, signals: [],
  pending: { needs: ['date', 'time', 'tz', 'duration'], reason: 'sem metadados', review: false, source: 'Manual' },
  ...o,
});
const timed = (o: Partial<Clip> = {}): Clip => clip({
  pending: null, durationS: 600,
  confirmed: { startMs: T0 + 60000, timeZone: 'America/Sao_Paulo', source: 'Metadados', fields: { date: 'auto', time: 'auto', tz: 'auto' } },
  ...o,
});
const project = (o: Partial<Project> = {}): Project => ({ ...emptyProject(), timeZone: 'America/Sao_Paulo', ...o });

describe('navegação: a conferência abre com clipes pendentes', () => {
  it('sem destino e sem FIT, só os vídeos bastam para abrir a conferência', () => {
    const p = project({ clips: [clip()] });
    const n = needsFor(1, p);
    expect(isBlocked(n)).toBe(false);
    expect(n.map((x) => x.key)).toEqual(['dest', 'fit']);
    expect(reachableStep(0, 1, p)).toBe(1);
  });
  it('sem vídeos, a conferência mostra o que falta em vez de ficar desativada', () => {
    const n = needsFor(1, project());
    expect(isBlocked(n)).toBe(true);
    expect(n[0]).toMatchObject({ key: 'videos', action: { run: { kind: 'videos' } } });
  });
  it('gerar lista destino, FIT e o clipe sem horário, cada um com causa, clipe e ação', () => {
    const n = needsFor(2, project({ clips: [clip()] }));
    expect(n.filter((x) => x.blocking).map((x) => x.key)).toEqual(['dest', 'fit', 'clip-c1']);
    expect(n.find((x) => x.key === 'clip-c1')).toMatchObject({
      clip: 'clipe_celular.mp4',
      text: 'não foi possível ler os metadados deste arquivo (formato não reconhecido). Informe data, horário, fuso e duração.',
      action: { label: 'Informar o início', run: { kind: 'clip', clipId: 'c1' } },
    });
    expect(n.every((x) => x.action || x.key === 'clip-more')).toBe(true);
  });
  it('um clipe pendente não bloqueia os outros (só fica fora da geração)', () => {
    const p = project({ destination: 'mimo', activity: activity(), clips: [timed({ id: 'ok', name: 'DJI.MP4' }), clip()] });
    const n = needsFor(2, p);
    expect(isBlocked(n)).toBe(false);
    expect(n.map((x) => `${x.clip}: ${x.text}`)).toEqual(['clipe_celular.mp4: não foi possível ler os metadados deste arquivo (formato não reconhecido). Informe data, horário, fuso e duração. Fica fora da geração.']);
    expect(reachableStep(1, 2, p)).toBe(2);
  });
});

describe('horário digitado vale ao continuar', () => {
  const base = () => project({ destination: 'mimo', activity: activity(), clips: [clip()] });
  const draft = (p: Project, v: { date: string; time: string; tz: string; dur: string }): Drafts => ({ c1: { ...initialDraft(p.clips[0]), ...v } });

  it('rascunho completo e válido libera a sincronização e é aplicado ao sair', () => {
    const p = base();
    const d = draft(p, { date: '28/11/2026', time: '12:40:00', tz: 'America/Sao_Paulo', dur: '2:00' });
    expect(isBlocked(needsFor(2, p))).toBe(true);
    expect(isBlocked(needsFor(2, p, d))).toBe(false);
    const out = applyTypedTimes(p, d);
    expect(out.p.clips[0].confirmed?.startMs).toBe(Date.parse('2026-11-28T15:40:00Z'));
    expect(out.p.clips[0].durationS).toBe(120);
    expect(out.drafts).toEqual({});
  });
  it('rascunho incompleto continua guardado e explica o que falta', () => {
    const p = base();
    const d = draft(p, { date: '28/11/2026', time: '12:4', tz: '', dur: '' });
    const out = applyTypedTimes(p, d);
    expect(out.p).toBe(p);
    expect(out.drafts.c1).toBeDefined();
    expect(needsFor(2, p, d).find((x) => x.key === 'clip-c1')?.text).toMatch(/horário digitado ainda não vale \(Informe o horário com segundos/);
  });
  it('rascunho de outra versão do clipe é ignorado', () => {
    const p = base();
    const d: Drafts = { c1: { ...initialDraft(p.clips[0]), sig: 'velho', date: '28/11/2026', time: '12:40:00', tz: 'UTC', dur: '60' } };
    expect(applyTypedTimes(p, d).p).toBe(p);
  });
  it('edição sem alteração é encerrada ao sair e o clipe volta a contar', () => {
    const p = project({ destination: 'mimo', activity: activity(), clips: [timed({ editing: true })] });
    expect(isBlocked(needsFor(2, p))).toBe(false);
    expect(applyTypedTimes(p, {}).p.clips[0].editing).toBe(false);
  });
});

describe('resultado: cobertura parcial pede autorização com um botão', () => {
  it('único clipe com início sem dados bloqueia e oferece gerar com os dados disponíveis', () => {
    const p = project({ destination: 'mimo', activity: activity(), clips: [timed({ confirmed: { startMs: T0 - 3000, timeZone: 'America/Sao_Paulo', source: 'x', fields: { date: 'auto', time: 'auto', tz: 'manual' } }, durationS: 1821 })] });
    const n = needsFor(2, p);
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ blocking: true, clip: 'clipe_celular.mp4', text: 'os primeiros 3 s estão sem dados.', action: { run: { kind: 'partial', clipId: 'c1' } } });
    const ok = { ...p, clips: p.clips.map((c) => ({ ...c, allowPartial: true })) };
    expect(isBlocked(needsFor(2, ok))).toBe(false);
  });
  it('clipe fora da atividade oferece revisar o horário', () => {
    const p = project({ destination: 'mimo', activity: activity(), clips: [timed({ confirmed: { startMs: T0 + 86400000, timeZone: 'America/Sao_Paulo', source: 'x', fields: { date: 'auto', time: 'auto', tz: 'auto' } } })] });
    expect(needsFor(2, p)[0]).toMatchObject({ blocking: true, action: { run: { kind: 'revise', clipId: 'c1' } } });
  });
});

describe('trocar o dia na conferência', () => {
  const onlyZone = (id: string, d: number): Clip => clip({
    id, name: `DJI_202611${d}114126_0001_D.MP4`, durationS: 60, metaStatus: 'ok',
    pending: { date: { y: 2026, mo: 11, d }, time: { h: 11, mi: 41, s: 26 }, needs: ['tz'], reason: 'falta o fuso', review: false, source: 'Metadados' },
  });
  it('aplicar o fuso em lote mantém o dia que a pessoa trocou', () => {
    const p = project({ clips: [onlyZone('a', 28), onlyZone('b', 28)] });
    const drafts: Drafts = { b: { ...initialDraft(p.clips[1]), date: '29/11/2026' } };
    const out = applyZoneToPending(p, 'America/Sao_Paulo', drafts);
    expect(out.p.clips[0].confirmed?.startMs).toBe(Date.parse('2026-11-28T14:41:26Z'));
    expect(out.p.clips[1].confirmed?.startMs).toBe(Date.parse('2026-11-29T14:41:26Z'));
    expect(out.p.clips[1].confirmed?.fields).toEqual({ date: 'manual', time: 'auto', tz: 'manual' });
    expect(out.drafts).toEqual({});
  });
  it('dia digitado pela metade não se perde ao aplicar o fuso em lote', () => {
    const p = project({ clips: [onlyZone('a', 28)] });
    const drafts: Drafts = { a: { ...initialDraft(p.clips[0]), date: '29/11/20' } };
    const out = applyZoneToPending(p, 'America/Sao_Paulo', drafts);
    expect(out.p.clips[0].confirmed).toBeNull();
    expect(out.drafts.a.date).toBe('29/11/20');
  });
  it('cópia da galeria pede conferência no app da câmera', () => {
    const c = clip({ pending: { date: { y: 2026, mo: 12, d: 3 }, time: { h: 18, mi: 5, s: 12 }, needs: ['date', 'time', 'tz'], reason: 'cópia', review: true, source: 'x' }, durationS: 60 });
    expect(pendingText(c)).toBe('confira a data e o horário no app da câmera');
    expect(needsFor(2, project({ clips: [c] })).find((n) => n.key === 'clip-c1')).toMatchObject({ clip: 'clipe_celular.mp4', text: 'é uma cópia sem o nome original da câmera (galeria ou outro app), e a data pode ser a da cópia.', action: { label: 'Conferir o início' } });
  });
});
