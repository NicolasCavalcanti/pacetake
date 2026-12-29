// Configuração de publicação, lida no build das variáveis VITE_* (veja .env.example e docs/CONFIGURACAO.md).
// Tudo o que depende de conta ou decisão do dono do projeto fica desligado quando vazio.
import type { Lang } from './i18n';

const env: Record<string, string | undefined> = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const clean = (v?: string) => (v ?? '').trim().replace(/\/+$/, '');
/** Só endereços https (ou http em localhost, para testes) entram em links e envios. */
export const safeUrl = (v: string) => (/^https:\/\/[^\s"'<>]+$/i.test(v) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^\s"'<>]*)?$/i.test(v) ? v : '');

/** Domínio oficial. Outro endereço (teste, espelho) entra por VITE_SITE_URL. */
export const DEFAULT_SITE_URL = 'https://getpacetake.com';
/** Endereço público do site, sem barra no fim. */
export const SITE_URL = safeUrl(clean(env.VITE_SITE_URL)) || DEFAULT_SITE_URL;
/** Caminho da ferramenta dentro do site: rota estática, sem depender de roteamento de SPA (RF-12). */
export const APP_PATH = 'app/';
export const APP_URL = `${SITE_URL}/${APP_PATH}`;

/** Páginas públicas que o app cita. O português fica na raiz; inglês e espanhol, em /en/ e /es/. */
export type SitePageId = 'home' | 'guides' | 'compatibility' | 'privacy' | 'support' | 'about' | 'contact' | 'terms';
export const LANG_PREFIX: Record<Lang, string> = { pt: '', en: 'en/', es: 'es/' };
export const PAGE_SLUG: Record<Exclude<SitePageId, 'guides'>, string> = {
  home: '', compatibility: 'compatibility/', privacy: 'privacy/', support: 'support/', about: 'about/', contact: 'contact/', terms: 'terms/',
};
/** Índice dos guias: o mesmo diretório dos guias de cada idioma (pt /guias/, en /en/guides/, es /es/guias/). */
export const GUIDES_SLUG: Record<Lang, string> = { pt: 'guias/', en: 'guides/', es: 'guias/' };
export const sitePath = (lang: Lang, page: SitePageId) => `${LANG_PREFIX[lang]}${page === 'guides' ? GUIDES_SLUG[lang] : PAGE_SLUG[page]}`;
export const sitePageUrl = (lang: Lang, page: SitePageId, base = SITE_URL) => `${base}/${sitePath(lang, page)}`;
/**
 * Base dos links da ferramenta para o site. Relativa quando ela roda em /app/ do próprio site: vale em http e em
 * https e em qualquer cópia do site completo. Absoluta no arquivo baixado, no artefato e no modo de desenvolvimento.
 */
export function siteBase(loc: { protocol: string; pathname: string } | undefined = typeof location === 'undefined' ? undefined : location): string {
  return loc && /^https?:$/.test(loc.protocol) && /\/app\/(index\.html)?$/.test(loc.pathname) ? '..' : SITE_URL;
}

/** Link externo de apoio (Ko-fi, GitHub Sponsors, Apoia.se…). Vazio: o apoio não aparece em lugar nenhum (RF-15). */
export const SUPPORT_URL = safeUrl(clean(env.VITE_SUPPORT_URL));

/** Contato público (e-mail ou página), na página de contato e na política de privacidade. Vazio: só o canal do GitHub. */
export const CONTACT = clean(env.VITE_CONTACT);

/** Código-fonte público do PaceTake: canal de contato sempre disponível (issues) e transparência na página Sobre. */
export const REPO_URL = safeUrl(clean(env.VITE_REPO_URL)) || 'https://github.com/NicolasCavalcanti/pacetake';

/** Nome de quem mantém o site, mostrado em Sobre e nos guias. Vazio: o texto fala em "desenvolvedor independente". */
export const OWNER_NAME = clean(env.VITE_OWNER_NAME);

/** Estatísticas agregadas opcionais (Umami). Sem ID do site, nada é carregado nem enviado (RF-13). */
export const ANALYTICS = {
  siteId: clean(env.VITE_ANALYTICS_SITE_ID),
  /** Servidor do Umami: o Cloud por padrão; um Umami próprio entra aqui. */
  host: safeUrl(clean(env.VITE_ANALYTICS_HOST)) || 'https://cloud.umami.is',
  /** Retenção informada na política de privacidade; precisa bater com o plano do Umami (Hobby: 6 meses). */
  retentionMonths: Math.max(1, Math.min(60, Number(clean(env.VITE_ANALYTICS_RETENTION_MONTHS)) || 6)),
  /** optout: conta por padrão (anônimo, sem cookies), com opção de desligar; optin: só depois de a pessoa permitir. */
  consent: (clean(env.VITE_ANALYTICS_CONSENT) === 'optin' ? 'optin' : 'optout') as ConsentMode,
};
export type ConsentMode = 'optin' | 'optout';
export const isSiteId = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export const analyticsConfigured = () => isSiteId(ANALYTICS.siteId);

/**
 * Google Analytics, pelo contêiner do Gerenciador de Tags (GTM-…), só nas páginas públicas e nunca na ferramenta
 * (/app/). A tag fica no HTML, com todos os cookies negados até a pessoa permitir (Consent Mode). GA_ID é a
 * propriedade (G-…) que está dentro do contêiner: serve para desligar os envios de quem recusa. Precisa dos dois;
 * faltando um, nada.
 */
export const GA_ID = clean(env.VITE_GA_ID);
export const isGaId = (v: string) => /^G-[A-Z0-9]{6,14}$/.test(v);
export const GTM_ID = clean(env.VITE_GTM_ID);
export const isGtmId = (v: string) => /^GTM-[A-Z0-9]{4,12}$/.test(v);

/**
 * Anúncios (Google AdSense), só nos guias e só depois do consentimento (RF-16). Só o ID do editor (ca-pub-…):
 * verificação do site no AdSense (meta tag e ads.txt), sem nenhum anúncio. Com o ID do bloco também: o espaço
 * de anúncio aparece nos guias. Vazio: nada.
 */
export const ADS = { client: clean(env.VITE_ADSENSE_CLIENT), slot: clean(env.VITE_ADSENSE_SLOT) };
export const isAdsClient = (client: string) => /^ca-pub-\d{10,20}$/.test(client);
export const isAdsConfig = (a: { client: string; slot: string }) => isAdsClient(a.client) && /^\d{6,20}$/.test(a.slot);
