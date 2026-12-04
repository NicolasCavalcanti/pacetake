// Estatísticas agregadas opcionais (RF-13) e envio opcional do retorno do editor (RF-14).
//
// - Sem ID do site (VITE_ANALYTICS_SITE_ID), nada é enviado nem perguntado.
// - Modo optout (padrão): conta de forma anônima, sem cookies, até a pessoa desligar no rodapé ou na página de
//   privacidade. Modo optin (VITE_ANALYTICS_CONSENT=optin): só depois que a pessoa permite.
// - A escolha fica neste navegador e pode ser mudada a qualquer hora.
// - Global Privacy Control ligado: não pergunta e não envia estatísticas.
// - Só saem eventos desta lista, com propriedades de valores fechados. Nunca saem arquivos, nomes de
//   arquivo, rotas, coordenadas, horários, hashes de atividade nem texto digitado.
// - O envio vai direto para a API do Umami (POST /api/send), sem script de terceiros na página.
import { ANALYTICS, SITE_URL, analyticsConfigured } from '../config';
import { APP_VERSION } from '../core/destinations';

export type Consent = 'granted' | 'denied' | null;
export const CONSENT_KEY = 'pacetake.analytics';

const DESTS = ['mimo', 'insta360-app', 'insta360-studio'] as const;
const COUNT = ['0', '1', '2-3', '4-10'] as const;
const YESNO = ['yes', 'no'] as const;

/** Eventos permitidos e os valores aceitos em cada propriedade (RF-13). Mudou aqui? Atualize docs/METRICAS.md. */
export const EVENTS = {
  /** primeiro arquivo (FIT ou vídeo) adicionado num projeto */
  flow_start: {},
  /** atividade lida e todos os clipes com metadados lidos */
  analysis_done: { clips: COUNT },
  /** situação inicial de cada clipe na conferência */
  clip_diagnosed: {
    status: ['aguardando-horario', 'precisa-revisao', 'aguardando-duracao', 'editando', 'aguardando-atividade', 'sem-correspondencia',
      'filmagem-a-confirmar', 'cobertura-parcial', 'pronto', 'gerado', 'erro-exportacao'],
    camera: ['dji', 'insta360', 'other', 'manual'],
    start: ['camera', 'typed'],
  },
  /** geração concluída (um lote) */
  export_done: { dest: DESTS, files: COUNT, failed: YESNO, partial: YESNO },
  /** arquivo baixado */
  download: { dest: DESTS, kind: ['fit', 'gpx', 'zip', 'report'] },
  /** retorno do editor, só quando a pessoa toca em Enviar (RF-14) */
  editor_feedback: {
    dest: DESTS, answer: ['worked', 'failed'], reason: ['time', 'rejected', 'indicators', 'not-found', 'other', 'none'],
    os: ['android', 'ios', 'windows', 'macos', 'linux', 'other', 'unknown'], editor_version: /^\d{1,4}(\.\d{1,4}){0,3}$/,
    device: ['mobile', 'desktop'], tracked: YESNO,
  },
} as const satisfies Record<string, Record<string, readonly string[] | RegExp>>;
export type EventName = keyof typeof EVENTS;

/** Propriedades presentes em todo evento. */
const COMMON = { v: /^\d+\.\d+\.\d+$/, lang: ['pt', 'en', 'es'] } as const;

/** Mantém só as propriedades previstas para o evento, com valores dentro do permitido. */
export function sanitize(name: EventName, data: Record<string, unknown>): Record<string, string> {
  const rules: Record<string, readonly string[] | RegExp> = { ...COMMON, ...EVENTS[name] };
  const out: Record<string, string> = {};
  for (const [k, rule] of Object.entries(rules)) {
    const v = data[k];
    if (typeof v !== 'string') continue;
    if (rule instanceof RegExp ? rule.test(v) : rule.includes(v)) out[k] = v;
  }
  return out;
}

export const countBucket = (n: number): (typeof COUNT)[number] => (n <= 0 ? '0' : n === 1 ? '1' : n <= 3 ? '2-3' : '4-10');

/** Família do sistema digitado pela pessoa (o texto em si nunca sai). */
export function osFamily(text?: string): (typeof EVENTS.editor_feedback.os)[number] {
  const s = (text ?? '').toLowerCase();
  if (!s.trim()) return 'unknown';
  if (/android/.test(s)) return 'android';
  if (/\bios\b|iphone|ipad/.test(s)) return 'ios';
  if (/windows|\bwin\b/.test(s)) return 'windows';
  if (/mac|os x/.test(s)) return 'macos';
  if (/linux|ubuntu/.test(s)) return 'linux';
  return 'other';
}
/** Só o número da versão do editor (ex.: "1.80.2"); o resto do texto é descartado. Números colados a
 * palavras (o 360 de "Insta360") não contam. */
export function versionNumber(text?: string): string {
  const s = text ?? '';
  return s.match(/(?<![\w.])\d{1,4}(?:\.\d{1,4}){1,3}(?![\w.])/)?.[0] ?? s.match(/(?<![\w.])\d{1,4}(?![\w.])/)?.[0] ?? '';
}

export interface Env {
  hostname: string; language: string; screen: string; referrer: string; path: string; title: string;
}

/** Corpo aceito pelo POST /api/send do Umami. Sem `name`, conta como visualização de página. */
export function buildBody(siteId: string, env: Env, name?: EventName, data?: Record<string, string>) {
  return {
    type: 'event' as const,
    payload: {
      website: siteId, hostname: env.hostname, language: env.language, screen: env.screen, title: env.title, url: env.path, referrer: env.referrer,
      ...(name ? { name, data: data ?? {} } : {}),
    },
  };
}

// --- Navegador ---------------------------------------------------------------------------------
const inBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

export function getConsent(): Consent {
  try { const v = localStorage.getItem(CONSENT_KEY); return v === 'granted' || v === 'denied' ? v : null; } catch { return null; }
}
const listeners = new Set<() => void>();
export const onConsentChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export function setConsent(c: 'granted' | 'denied') {
  try { localStorage.setItem(CONSENT_KEY, c); } catch { /* sem armazenamento: vale só nesta página */ }
  memo = c;
  listeners.forEach((fn) => fn());
  if (c === 'granted') pageview();
}
let memo: Consent = null;
const consent = (): Consent => getConsent() ?? memo;

/** Global Privacy Control: pedido do navegador para não compartilhar dados. */
export const gpc = () => inBrowser() && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

/** Só envia no site oficial (nunca do arquivo baixado, do Claude ou de testes locais). */
export function onOfficialSite(): boolean {
  if (!inBrowser()) return false;
  try {
    const host = new URL(SITE_URL).hostname;
    return (location.protocol === 'https:' || location.protocol === 'http:') && (location.hostname === host || location.hostname === `www.${host}`);
  } catch { return false; }
}

/** Estatísticas valem neste site? (configuradas, no site oficial e sem GPC) */
export const analyticsAvailable = () => analyticsConfigured() && onOfficialSite() && !gpc();
/** Dá para perguntar? Só no modo optin, sem resposta ainda. */
export const canAsk = () => ANALYTICS.consent === 'optin' && analyticsAvailable() && consent() === null;
/** Estatísticas ligadas: no optout, até a pessoa desligar; no optin, depois que ela permite. */
export const tracking = () => analyticsAvailable() && (ANALYTICS.consent === 'optout' ? consent() !== 'denied' : consent() === 'granted');

function browserEnv(): Env {
  let referrer = '';
  try { const r = document.referrer ? new URL(document.referrer) : null; if (r && r.hostname !== location.hostname) referrer = r.origin; } catch { /* sem referência */ }
  return {
    hostname: location.hostname, language: navigator.language || '', screen: `${screen.width}x${screen.height}`,
    referrer, path: '/app/', title: 'PaceTake',
  };
}

const lang = () => (document.documentElement.lang || 'pt').slice(0, 2);

function send(body: ReturnType<typeof buildBody>) {
  try {
    void fetch(`${ANALYTICS.host}/api/send`, {
      method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' },
      keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', mode: 'cors',
    }).catch(() => { /* estatística perdida não afeta o app */ });
  } catch { /* idem */ }
}

/** Registra um evento, se a pessoa permitiu. */
export function track(name: EventName, data: Record<string, unknown> = {}) {
  if (!tracking()) return;
  send(buildBody(ANALYTICS.siteId, browserEnv(), name, sanitize(name, { v: APP_VERSION, lang: lang(), ...data })));
}

/** Visualização da ferramenta, se a pessoa permitiu. */
export function pageview() {
  if (!tracking()) return;
  send(buildBody(ANALYTICS.siteId, browserEnv()));
}

/** O envio do retorno do editor existe neste site? (precisa de ID configurado e do site oficial) */
export const feedbackSendable = () => analyticsConfigured() && onOfficialSite();

/** Envia o retorno do editor por pedido explícito da pessoa (RF-14). Vale mesmo sem as estatísticas ligadas. */
export function sendFeedback(data: { dest: string; answer: string; reason?: string; os?: string; editorVersion?: string }): boolean {
  if (!feedbackSendable()) return false;
  const mobile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  send(buildBody(ANALYTICS.siteId, browserEnv(), 'editor_feedback', sanitize('editor_feedback', {
    v: APP_VERSION, lang: lang(), dest: data.dest, answer: data.answer, reason: data.reason ?? 'none',
    os: osFamily(data.os), editor_version: versionNumber(data.editorVersion), device: mobile ? 'mobile' : 'desktop',
    tracked: tracking() ? 'yes' : 'no',
  })));
  return true;
}
