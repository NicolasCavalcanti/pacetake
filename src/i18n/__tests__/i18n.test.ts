import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ENTRIES } from '../entries';
import { getLang, setLang, t, tx, txLines } from '..';

const SRC = join(__dirname, '..', '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === '__tests__' ? [] : sourceFiles(p);
    return /\.(ts|tsx)$/.test(name) && !p.endsWith('entries.ts') ? [p] : [];
  });
}

/** Chaves literais usadas em t('…') e tk('…') no código. */
function usedKeys(): { key: string; where: string }[] {
  const out: { key: string; where: string }[] = [];
  const re = /\b(?:t|tk)\(\s*(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`([^`$]*)`)/g;
  for (const f of sourceFiles(SRC)) {
    // comentários saem, mantendo a numeração das linhas
    const text = readFileSync(f, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
      .replace(/^\s*\/\/.*$/gm, '');
    for (const m of text.matchAll(re)) {
      const raw = m[1] ?? m[2] ?? m[3] ?? '';
      const key = raw.replace(/\\(['"\\])/g, '$1');
      out.push({ key, where: `${relative(SRC, f)}:${text.slice(0, m.index).split('\n').length}` });
    }
  }
  return out;
}

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const marks = (s: string) => [(s.match(/\*\*/g) ?? []).length, (s.match(/`/g) ?? []).length];

describe('traduções', () => {
  afterEach(() => setLang('pt'));

  it('todo texto usado no código tem inglês e espanhol', () => {
    const known = new Set(ENTRIES.map((e) => e[0]));
    const missing = usedKeys().filter((u) => !known.has(u.key)).map((u) => `${u.where}: ${u.key}`);
    expect(missing).toEqual([]);
  });

  it('variáveis e marcações iguais nas três colunas, sem chaves repetidas', () => {
    const seen = new Set<string>();
    for (const [pt, en, es] of ENTRIES) {
      expect(seen.has(pt), `repetida: ${pt}`).toBe(false);
      seen.add(pt);
      for (const tr of [en, es]) {
        expect(tr.trim().length, `vazia: ${pt}`).toBeGreaterThan(0);
        expect(vars(tr), pt).toEqual(vars(pt));
        expect(marks(tr), pt).toEqual(marks(pt));
        expect(tr.startsWith(' '), `espaço inicial: ${pt}`).toBe(pt.startsWith(' '));
      }
    }
  });

  it('sem traduções esquecidas no código (chaves que ninguém usa ficam fora da lista)', () => {
    // Textos guardados em variáveis (ex.: deltaSource) não aparecem como t('…'): ficam listados aqui.
    const indirect = new Set(['global', 'exceção do clipe']);
    const used = new Set(usedKeys().map((u) => u.key));
    const unused = ENTRIES.map((e) => e[0]).filter((k) => !used.has(k) && !indirect.has(k));
    expect(unused).toEqual([]);
  });

  it('traduz com variáveis e volta ao português', () => {
    setLang('en');
    expect(t('Registros: {n}', { n: 5 })).toBe('Records: 5');
    setLang('es');
    expect(t('Registros: {n}', { n: 5 })).toBe('Registros: 5');
    expect(t('texto sem tradução')).toBe('texto sem tradução');
    setLang('pt');
    expect(getLang()).toBe('pt');
  });

  it('retraduz mensagens já guardadas, inclusive as montadas com valores', () => {
    setLang('pt');
    const fixed = t('Não foi possível ler o arquivo.');
    const built = t('O FIT tem {n} sessões (multiesporte). Nesta versão, use uma atividade com uma única sessão.', { n: 3 });
    const nested = t('{v} (nome do arquivo)', { v: '12/09/2026 12:07:37' });
    const lines = [t('Formato não aceito, arquivo(s) ignorado(s): {names}. Use os vídeos da câmera em MP4, MOV ou INSV (LRV e LRF são agrupados à gravação).', { names: 'a.avi, b.mkv' }), t('Nesta versão, um projeto aceita até {max} clipes.', { max: 10 })].join('\n');
    setLang('en');
    expect(tx(fixed)).toBe('The file could not be read.');
    expect(tx(built)).toBe('The FIT file has 3 sessions (multisport). In this version, use an activity with a single session.');
    expect(tx(nested)).toBe('12/09/2026 12:07:37 (file name)');
    expect(txLines(lines)).toBe('Format not accepted, file(s) ignored: a.avi, b.mkv. Use the camera videos in MP4, MOV or INSV (LRV and LRF are grouped with their recording).\nIn this version, a project takes up to 10 clips.');
    const enBuilt = tx(built);
    setLang('es');
    expect(tx(enBuilt)).toBe('El FIT tiene 3 sesiones (multideporte). En esta versión, usa una actividad con una sola sesión.');
    expect(tx('nome-de-arquivo-qualquer.mp4')).toBe('nome-de-arquivo-qualquer.mp4');
  });
});
