// Idiomas do PaceTake. O texto-fonte é o português: t('texto em português') devolve a tradução do
// idioma atual (inglês ou espanhol) ou o próprio texto. Variáveis entram como {nome}.
import { ENTRIES } from './entries';

export type Lang = 'pt' | 'en' | 'es';
export const LANGS: { id: Lang; label: string; html: string; locale: string }[] = [
  { id: 'pt', label: 'Português', html: 'pt-BR', locale: 'pt-BR' },
  { id: 'en', label: 'English', html: 'en', locale: 'en-GB' },
  { id: 'es', label: 'Español', html: 'es', locale: 'es-ES' },
];

const EN = new Map<string, string>();
const ES = new Map<string, string>();
/** Qualquer tradução conhecida → texto-fonte, para retraduzir textos guardados quando o idioma muda. */
const REV = new Map<string, string>();
for (const [pt, en, es] of ENTRIES) {
  EN.set(pt, en); ES.set(pt, es);
  REV.set(en, pt); REV.set(es, pt);
}

const STORE_KEY = 'pacetake.lang';
const isLang = (v: unknown): v is Lang => v === 'pt' || v === 'en' || v === 'es';

/** Idioma pedido no endereço (?lang=, vindo das páginas do site); senão, o salvo pela pessoa; senão, o do
 * navegador (pt, en ou es); senão, inglês. */
export function detectLang(): Lang {
  try { const q = new URLSearchParams(location.search).get('lang'); if (isLang(q)) return q; } catch { /* sem endereço */ }
  try { const v = localStorage.getItem(STORE_KEY); if (isLang(v)) return v; } catch { /* sem armazenamento local */ }
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const list = nav ? (nav.languages?.length ? nav.languages : [nav.language]) : [];
  for (const l of list) { const p = String(l || '').toLowerCase().slice(0, 2); if (isLang(p)) return p; }
  return 'en';
}

// Na página, detecta; no worker e nos testes, começa em português até receber o idioma.
let current: Lang = typeof document !== 'undefined' ? detectLang() : 'pt';

export const getLang = () => current;
export function setLang(l: Lang, persist = false) {
  current = l;
  if (persist) { try { localStorage.setItem(STORE_KEY, l); } catch { /* sem armazenamento local */ } }
}
export const langInfo = (l: Lang = current) => LANGS.find((x) => x.id === l)!;

/** Traduz um texto-fonte em português. */
export function t(src: string, vars?: Record<string, string | number>): string {
  const s = current === 'en' ? EN.get(src) ?? src : current === 'es' ? ES.get(src) ?? src : src;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

/** Marca um texto-fonte guardado em dados (traduzido depois, com t(valor)). */
export const tk = (src: string) => src;

// --- Retradução de textos já guardados -------------------------------------------------------
// Mensagens criadas antes de uma troca de idioma (aviso, motivo, verificação) ficam guardadas no
// estado já traduzidas. Para mostrá-las no idioma novo, tx() encontra a frase de origem: direto,
// quando é um texto fixo, ou pelo modelo com variáveis, quando a frase foi montada com {valores}.
interface Tpl { src: string; re: RegExp; names: string[]; lit: number }
let TPLS: Tpl[] | null = null;
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function templates(): Tpl[] {
  if (TPLS) return TPLS;
  const out: Tpl[] = [];
  for (const row of ENTRIES) {
    if (!/\{\w+\}/.test(row[0])) continue;
    for (const form of new Set(row)) {
      const parts = form.split(/\{(\w+)\}/);
      const names: string[] = [];
      let re = '^';
      let lit = 0;
      parts.forEach((part, i) => {
        if (i % 2) { names.push(part); re += '([\\s\\S]*?)'; } else { re += escRe(part); lit += part.trim().length; }
      });
      // modelos quase sem texto fixo casariam com qualquer coisa
      if (lit >= 4) out.push({ src: row[0], re: new RegExp(re + '$'), names, lit });
    }
  }
  out.sort((a, b) => b.lit - a.lit);
  return (TPLS = out);
}
const TX_CACHE = new Map<string, string>();

/** Retraduz um texto já guardado (em qualquer idioma) para o idioma atual. */
export function tx(stored: string): string {
  if (!stored) return stored;
  if (EN.has(stored)) return t(stored);
  const fixed = REV.get(stored);
  if (fixed !== undefined) return t(fixed);
  const key = current + '\u0000' + stored;
  const hit = TX_CACHE.get(key);
  if (hit !== undefined) return hit;
  let res = stored;
  for (const tpl of templates()) {
    const m = tpl.re.exec(stored);
    if (!m) continue;
    const vars: Record<string, string> = {};
    tpl.names.forEach((n, i) => { if (!(n in vars)) vars[n] = tx(m[i + 1]); });
    res = t(tpl.src, vars);
    break;
  }
  if (TX_CACHE.size > 2000) TX_CACHE.clear();
  TX_CACHE.set(key, res);
  return res;
}

/** Retraduz um texto guardado com várias frases, uma por linha. */
export const txLines = (stored: string) => stored.split('\n').map(tx).join('\n');

/** Número com separador decimal do idioma. */
export const fmtDec = (x: number, digits: number) => (current === 'en' ? x.toFixed(digits) : x.toFixed(digits).replace('.', ','));
export const fmtInt = (n: number) => n.toLocaleString(langInfo().locale);
