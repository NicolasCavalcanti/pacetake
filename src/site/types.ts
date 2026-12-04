// Tipos do site público (RF-12): páginas estáticas geradas no build, em português, inglês e espanhol.
import type { DestinationId } from '../core/types';
import type { Lang } from '../i18n';

/** Um texto nos três idiomas. Aceita **negrito**, `código` e [link](destino) (veja md.tsx). */
export type Tri = Record<Lang, string>;
export const SITE_LANGS: Lang[] = ['pt', 'en', 'es'];
export const HTML_LANG: Record<Lang, string> = { pt: 'pt-BR', en: 'en', es: 'es' };
export const OG_LOCALE: Record<Lang, string> = { pt: 'pt_BR', en: 'en_GB', es: 'es_ES' };

export interface SiteConfig {
  /** endereço público, sem barra no fim (ex.: https://getpacetake.com) */
  siteUrl: string;
  /** link externo de apoio; vazio: sem apoio */
  supportUrl: string;
  /** contato de privacidade (e-mail ou página); vazio: sem contato */
  contact: string;
  analytics: { siteId: string; host: string; retentionMonths: number; consent: 'optin' | 'optout' };
  /** client sozinho: só verificação do site no AdSense; client e slot: espaço de anúncio nos guias. */
  ads: { client: string; slot: string };
  version: string;
  /** data de revisão do conteúdo, AAAA-MM-DD (sitemap e páginas) */
  updated: string;
}

export type GuideId = 'dji-mimo' | 'insta360-app' | 'insta360-studio' | 'original-time' | 'out-of-sync';

/** Bloco de conteúdo de um guia. */
export type Block =
  | { h2: Tri }
  | { p: Tri }
  | { ul: Tri[] }
  | { ol: Tri[] }
  /** passos de importação do destino (textos do app, já traduzidos) */
  | { importSteps: DestinationId }
  /** observações do destino e a alternativa da matriz de compatibilidade */
  | { notes: DestinationId }
  /** situação do destino na matriz de compatibilidade */
  | { compat: DestinationId }
  /** captura do app Insta360 com o caminho até o horário com segundos */
  | { figure: 'insta360-info' }
  | { callout: Tri };

export interface GuideDef {
  id: GuideId;
  slug: Tri;
  title: Tri;
  description: Tri;
  h1: Tri;
  lead: Tri;
  /** frase curta para as listas de guias */
  card: Tri;
  dest?: DestinationId;
  body: Block[];
  related: GuideId[];
}

export type PageKind = 'home' | 'guide' | 'compatibility' | 'privacy' | 'support';
export interface PageDef {
  id: string;
  kind: PageKind;
  /** caminho de cada idioma a partir da raiz do site, terminado em / ('' é a raiz) */
  paths: Record<Lang, string>;
  guide?: GuideDef;
}
