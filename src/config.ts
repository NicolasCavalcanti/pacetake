// Configuração de publicação, lida no build das variáveis VITE_* (veja .env.example).
// Tudo o que depende de conta ou decisão do dono do projeto fica desligado quando vazio.

const env: Record<string, string | undefined> = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const clean = (v?: string) => (v ?? '').trim().replace(/\/+$/, '');

/** Endereço público do site, sem barra no fim. Troque pelo domínio oficial quando ele estiver no ar. */
export const SITE_URL = clean(env.VITE_SITE_URL) || 'https://nicolascavalcanti.github.io/pacetake';
/** Endereço da ferramenta. */
export const APP_URL = `${SITE_URL}/`;

/** Link externo de apoio (Ko-fi, GitHub Sponsors…). Vazio: o link não aparece. */
export const SUPPORT_URL = clean(env.VITE_SUPPORT_URL);

/** Métricas agregadas opcionais (Umami). Sem ID do site, nada é carregado nem enviado. */
export const ANALYTICS = {
  provider: (clean(env.VITE_ANALYTICS_PROVIDER) || 'umami') as 'umami',
  siteId: clean(env.VITE_ANALYTICS_SITE_ID),
  scriptUrl: clean(env.VITE_ANALYTICS_SCRIPT_URL) || 'https://cloud.umami.is/script.js',
};
export const analyticsConfigured = () => !!ANALYTICS.siteId;
