// Gera o site público estático (RF-12): início, guias, compatibilidade, privacidade e apoio, em pt/en/es,
// com canonical, hreflang, sitemap.xml, robots.txt e 404.html. Roda no build (scripts/build-site.mjs),
// depois do app, que fica em /app/. Não mexe na pasta do app.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { ADS, ANALYTICS, APP_PATH, CONTACT, GA_ID, GTM_ID, OWNER_NAME, REPO_URL, SITE_URL, SUPPORT_URL, analyticsConfigured, isAdsClient, isAdsConfig, isGaId, isGtmId, sitePath, type SitePageId } from '../config';
import { APP_VERSION } from '../core/destinations';
import { getLang, setLang } from '../i18n';
import { GUIDES } from './guides';
import { AboutPage, CompatPage, ContactPage, GuidePage, GuidesIndexPage, HomePage, NotFoundPage, PrivacyPage, SupportPage, TermsPage, googleTag, guidePath, relPath, type Assets, type Ctx } from './render';
import { HTML_LANG, SITE_LANGS, type PageDef, type PageKind, type SiteConfig } from './types';

/** Data de revisão do conteúdo do site. Atualize ao mudar textos, guias ou a matriz. */
export const SITE_UPDATED = '2026-12-29';

/** Configuração a partir das variáveis do build (src/config.ts). */
export function siteConfigFromEnv(): SiteConfig {
  return {
    siteUrl: SITE_URL,
    supportUrl: SUPPORT_URL,
    contact: CONTACT,
    repoUrl: REPO_URL,
    owner: OWNER_NAME,
    analytics: analyticsConfigured()
      ? { siteId: ANALYTICS.siteId, host: ANALYTICS.host, retentionMonths: ANALYTICS.retentionMonths, consent: ANALYTICS.consent }
      : { siteId: '', host: ANALYTICS.host, retentionMonths: ANALYTICS.retentionMonths, consent: ANALYTICS.consent },
    google: isGtmId(GTM_ID) && isGaId(GA_ID) ? { gtmId: GTM_ID, gaId: GA_ID } : null,
    ads: { client: isAdsClient(ADS.client) ? ADS.client : '', slot: isAdsConfig(ADS) ? ADS.slot : '' },
    version: APP_VERSION,
    updated: SITE_UPDATED,
  };
}

const paths = (id: SitePageId) => Object.fromEntries(SITE_LANGS.map((l) => [l, sitePath(l, id)])) as PageDef['paths'];

/** Páginas do site. A de apoio só existe com link de apoio configurado. */
export function sitePages(cfg: SiteConfig): PageDef[] {
  const pages: PageDef[] = [
    { id: 'home', kind: 'home', paths: paths('home') },
    { id: 'guides', kind: 'guides', paths: paths('guides') },
    ...GUIDES.map((g): PageDef => ({ id: `guide:${g.id}`, kind: 'guide', guide: g, paths: Object.fromEntries(SITE_LANGS.map((l) => [l, guidePath(g.id, l)])) as PageDef['paths'] })),
    { id: 'compatibility', kind: 'compatibility', paths: paths('compatibility') },
    { id: 'about', kind: 'about', paths: paths('about') },
    { id: 'contact', kind: 'contact', paths: paths('contact') },
    { id: 'privacy', kind: 'privacy', paths: paths('privacy') },
    { id: 'terms', kind: 'terms', paths: paths('terms') },
  ];
  if (cfg.supportUrl) pages.push({ id: 'support', kind: 'support', paths: paths('support') });
  return pages;
}

const VIEWS: Record<PageKind, (c: Ctx) => React.ReactElement> = {
  home: (c) => <HomePage c={c} />,
  guides: (c) => <GuidesIndexPage c={c} />,
  about: (c) => <AboutPage c={c} />,
  contact: (c) => <ContactPage c={c} />,
  terms: (c) => <TermsPage c={c} />,
  guide: (c) => <GuidePage c={c} g={c.page.guide!} />,
  compatibility: (c) => <CompatPage c={c} />,
  privacy: (c) => <PrivacyPage c={c} />,
  support: (c) => <SupportPage c={c} />,
};

const FONTS: [family: string, weight: number, file: string][] = [
  ['Inter', 400, '@fontsource/inter/files/inter-latin-400-normal.woff2'],
  ['Inter', 600, '@fontsource/inter/files/inter-latin-600-normal.woff2'],
  ['Inter', 700, '@fontsource/inter/files/inter-latin-700-normal.woff2'],
  ['Manrope', 700, '@fontsource/manrope/files/manrope-latin-700-normal.woff2'],
  ['Manrope', 800, '@fontsource/manrope/files/manrope-latin-800-normal.woff2'],
];

const FAVICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" rx="40" fill="#101820"/><g transform="translate(26 31)" fill="#C6F34A"><rect y="20" width="96" height="24" rx="12"/><rect x="12" y="64" width="96" height="24" rx="12"/><rect x="58" width="22" height="98" rx="11"/></g></svg>\n';

const hashName = (name: string, data: string | Buffer) => {
  const h = createHash('sha256').update(data).digest('hex').slice(0, 10);
  const dot = name.lastIndexOf('.');
  return `${name.slice(0, dot)}.${h}${name.slice(dot)}`;
};
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** O React escreve alguns atributos em camelCase; o HTML não diferencia, mas validadores e robôs preferem minúsculas. */
const tidy = (html: string) => html.replace(/ (hrefLang|charSet|tabIndex)=/g, (_m, a: string) => ` ${a.toLowerCase()}=`);

export interface BuildResult { files: string[]; pages: PageDef[]; assets: Assets }

/**
 * Escreve o site em outDir (normalmente dist/). Apaga antes o que o site gerou da outra vez, sem tocar em app/.
 * root: raiz do projeto (para ler o CSS, o script, as fontes e as imagens).
 */
export function buildSite(outDir: string, cfg: SiteConfig = siteConfigFromEnv(), root = process.cwd()): BuildResult {
  if (existsSync(outDir)) for (const name of readdirSync(outDir)) if (name !== 'app') rmSync(join(outDir, name), { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const files: string[] = [];
  const write = (rel: string, data: string | Buffer) => {
    const p = join(outDir, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, data);
    files.push(rel);
  };

  // Fontes (só o subconjunto latino, o mesmo do app) e folha de estilo com nome por conteúdo
  const faces: string[] = [];
  for (const [family, weight, file] of FONTS) {
    const name = file.split('/').pop()!;
    write(`assets/fonts/${name}`, readFileSync(join(root, 'node_modules', file)));
    faces.push(`@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:url(fonts/${name}) format('woff2')}`);
  }
  const css = faces.join('\n') + '\n' + readFileSync(join(root, 'src/site/site.css'), 'utf8');
  const js = readFileSync(join(root, 'src/site/client.js'), 'utf8');
  const assets: Assets = { css: `assets/${hashName('site.css', css)}`, js: `assets/${hashName('site.js', js)}`, og: 'assets/og.png', icon: 'favicon.svg' };
  write(assets.css, css);
  write(assets.js, js);
  write(assets.og, readFileSync(join(root, 'src/site/og.png')));
  write(assets.icon, FAVICON);

  // Imagens importadas pelos componentes do app (ex.: captura do Insta360) chegam como /src/assets/…
  const copied = new Map<string, string>();
  const rewriteAssets = (html: string, pagePath: string) => html.replace(/\/src\/assets\/([\w.-]+)/g, (_m, name: string) => {
    let target = copied.get(name);
    if (!target) {
      const data = readFileSync(join(root, 'src/assets', name));
      target = `assets/${hashName(name, data)}`;
      write(target, data);
      copied.set(name, target);
    }
    return relPath(pagePath, target);
  });

  const pages = sitePages(cfg);
  const before = getLang();
  try {
    for (const page of pages) {
      for (const lang of SITE_LANGS) {
        setLang(lang);
        const c: Ctx = { lang, cfg, page, assets };
        const html = '<!DOCTYPE html>\n' + tidy(renderToStaticMarkup(VIEWS[page.kind](c))).replace('<title>', () => `${googleTag(cfg)}<title>`);
        write(`${page.paths[lang]}index.html`, rewriteAssets(html, page.paths[lang]));
      }
    }
    setLang('pt');
    const nf = { lang: 'pt' as const, cfg, page: pages[0], assets };
    write('404.html', '<!DOCTYPE html>\n' + tidy(renderToStaticMarkup(<NotFoundPage c={nf} />)));
  } finally {
    setLang(before);
  }

  // Sitemap com as versões de idioma de cada página, mais a ferramenta
  const abs = (p: string) => `${cfg.siteUrl}/${p}`;
  const urls = pages.map((page) => SITE_LANGS.map((l) => [
    '  <url>',
    `    <loc>${xml(abs(page.paths[l]))}</loc>`,
    `    <lastmod>${cfg.updated}</lastmod>`,
    ...SITE_LANGS.map((x) => `    <xhtml:link rel="alternate" hreflang="${HTML_LANG[x]}" href="${xml(abs(page.paths[x]))}"/>`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xml(abs(page.paths.en))}"/>`,
    '  </url>',
  ].join('\n')).join('\n'));
  urls.push(`  <url>\n    <loc>${xml(abs(APP_PATH))}</loc>\n    <lastmod>${cfg.updated}</lastmod>\n  </url>`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('sitemap.xml')}\n`);
  // AdSense: a linha do ads.txt (vendedor autorizado) acompanha o ID do editor, com ou sem anúncios ligados
  if (cfg.ads.client) write('ads.txt', `google.com, ${cfg.ads.client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
  // .nojekyll: o GitHub Pages serve os arquivos como estão
  write('.nojekyll', '');
  return { files, pages, assets };
}
