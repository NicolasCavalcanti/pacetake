// Site público (RF-12, RF-15, RF-16, RF-17): páginas nos três idiomas, SEO, links e recursos opcionais.
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, normalize, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPAT, COMPAT_LABEL } from '../../core/compat';
import { buildSite, siteConfigFromEnv, sitePages } from '../build';
import { COMPAT_PAGE, HOME, NOT_FOUND, PRIVACY_PAGE, SUPPORT_PAGE, UI, platformName } from '../content';
import { GUIDES } from '../guides';
import { relPath } from '../render';
import { siteBase, sitePageUrl } from '../../config';
import { HTML_LANG, SITE_LANGS, type SiteConfig } from '../types';

const ROOT = resolve(__dirname, '../../..');
const SITE = 'https://getpacetake.com';
const config = (over: Partial<SiteConfig> = {}): SiteConfig => ({
  ...siteConfigFromEnv(), siteUrl: SITE, supportUrl: '', contact: '',
  analytics: { siteId: '', host: 'https://cloud.umami.is', retentionMonths: 6, consent: 'optout' }, ads: { client: '', slot: '' }, ...over,
});
const FULL = config({
  supportUrl: 'https://buymeacoffee.com/pacetake', contact: 'privacidade@example.com',
  analytics: { siteId: '6f1c0f7e-1b2a-4c3d-9e8f-0a1b2c3d4e5f', host: 'https://cloud.umami.is', retentionMonths: 6, consent: 'optout' },
  ads: { client: 'ca-pub-1234567890123456', slot: '1234567890' },
});

function build(cfg: SiteConfig) {
  const dir = mkdtempSync(join(tmpdir(), 'pacetake-site-'));
  const res = buildSite(dir, cfg, ROOT);
  const read = (p: string) => readFileSync(join(dir, p), 'utf8');
  return { dir, res, read };
}
const htmlFiles = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? htmlFiles(p) : n.endsWith('.html') ? [p] : [];
});
/** Texto visível: sem scripts, estilos, código, SVG nem atributos. */
const visibleText = (html: string) => html
  .replace(/<(script|style|code|svg)\b[\s\S]*?<\/\1>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ');

const plain = build(config());
const full = build(FULL);

describe('site público', () => {
  it('gera início, guias, compatibilidade e privacidade nos três idiomas', () => {
    const pages = sitePages(config());
    expect(pages.map((p) => p.kind)).toEqual(['home', 'guide', 'guide', 'guide', 'guide', 'guide', 'compatibility', 'privacy']);
    for (const page of pages) for (const l of SITE_LANGS) expect(existsSync(join(plain.dir, page.paths[l], 'index.html')), page.paths[l]).toBe(true);
    expect(existsSync(join(plain.dir, '404.html'))).toBe(true);
    // português na raiz, inglês e espanhol em pastas próprias, ferramenta em /app/
    expect(pages[0].paths).toEqual({ pt: '', en: 'en/', es: 'es/' });
    expect(plain.read('index.html')).toContain('href="app/?lang=pt"');
    expect(plain.read('en/index.html')).toContain('href="../app/?lang=en"');
  });

  it('cada página tem idioma, título, descrição, canonical, hreflang e x-default', () => {
    for (const page of plain.res.pages) {
      for (const l of SITE_LANGS) {
        const html = plain.read(`${page.paths[l]}index.html`);
        const where = `${page.id} ${l}`;
        expect(html.startsWith('<!DOCTYPE html>'), where).toBe(true);
        expect(html, where).toContain(`<html lang="${HTML_LANG[l]}">`);
        expect(html, where).toContain(`<link rel="canonical" href="${SITE}/${page.paths[l]}"/>`);
        for (const x of SITE_LANGS) expect(html, where).toContain(`<link rel="alternate" hreflang="${HTML_LANG[x]}" href="${SITE}/${page.paths[x]}"/>`);
        expect(html, where).toContain(`<link rel="alternate" hreflang="x-default" href="${SITE}/${page.paths.en}"/>`);
        const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
        const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
        expect(title.length, `${where}: ${title}`).toBeGreaterThan(10);
        expect(title.length, `${where}: ${title}`).toBeLessThanOrEqual(72);
        expect(desc.length, `${where}: ${desc}`).toBeGreaterThanOrEqual(60);
        expect(desc.length, `${where}: ${desc}`).toBeLessThanOrEqual(175);
        expect((html.match(/<h1[ >]/g) ?? []).length, where).toBe(1);
      }
    }
  });

  it('títulos e endereços não se repetem dentro de um idioma', () => {
    for (const l of SITE_LANGS) {
      const titles = plain.res.pages.map((p) => plain.read(`${p.paths[l]}index.html`).match(/<title>([^<]*)<\/title>/)![1]);
      expect(new Set(titles).size).toBe(titles.length);
    }
    const all = plain.res.pages.flatMap((p) => SITE_LANGS.map((l) => p.paths[l]));
    expect(new Set(all).size).toBe(all.length);
  });

  it('todo link interno aponta para um arquivo gerado (ou para a ferramenta em /app/)', () => {
    for (const { dir } of [plain, full]) {
      const bad: string[] = [];
      for (const file of htmlFiles(dir)) {
        const notFound = file.endsWith('404.html'); // a 404 parte da raiz do site, porque é servida em qualquer endereço
        const html = readFileSync(file, 'utf8');
        for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
          const url = m[1].replace(/&amp;/g, '&');
          if (/^(https?:|mailto:|data:|#)/.test(url)) continue;
          if (notFound !== url.startsWith('/')) { bad.push(`${relative(dir, file)} → ${url} (${notFound ? 'deveria partir da raiz' : 'deveria ser relativo'})`); continue; }
          const clean = url.split('#')[0].split('?')[0];
          let target = notFound ? join(dir, clean) : normalize(join(dirname(file), clean));
          if (clean.endsWith('/') || clean === '' || clean === './') target = join(target, 'index.html');
          const rel = relative(dir, target);
          if (rel.startsWith('app')) continue;
          if (!existsSync(target)) bad.push(`${relative(dir, file)} → ${url}`);
        }
      }
      expect(bad).toEqual([]);
    }
  });

  it('links absolutos internos usam o domínio configurado', () => {
    const other = build(config({ siteUrl: 'https://exemplo.test' }));
    const html = other.read('en/compatibility/index.html');
    expect(html).toContain('<link rel="canonical" href="https://exemplo.test/en/compatibility/"/>');
    expect(html).not.toContain('getpacetake.com');
    expect(html).not.toContain('github.io');
    expect(other.read('robots.txt')).toContain('Sitemap: https://exemplo.test/sitemap.xml');
  });

  it('a 404 parte da raiz do site, sem o domínio (funciona em http e https), inclusive com o site numa subpasta', () => {
    expect(plain.read('404.html')).toContain('href="/en/"');
    expect(plain.read('404.html')).not.toContain('getpacetake.com');
    const sub = build(config({ siteUrl: 'https://exemplo.test/pacetake' }));
    const urls = [...sub.read('404.html').matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(5);
    expect(urls.filter((u) => !u.startsWith('/pacetake/'))).toEqual([]);
  });

  it('sitemap traz todas as páginas com as versões de idioma, e robots aponta para ele', () => {
    const sm = plain.read('sitemap.xml');
    for (const page of plain.res.pages) for (const l of SITE_LANGS) expect(sm).toContain(`<loc>${SITE}/${page.paths[l]}</loc>`);
    expect(sm).toContain(`<loc>${SITE}/app/</loc>`);
    expect((sm.match(/hreflang="x-default"/g) ?? []).length).toBe(plain.res.pages.length * 3);
    expect(plain.read('robots.txt')).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
    expect(plain.read('404.html')).toContain('<meta name="robots" content="noindex"/>');
  });

  it('sem contas configuradas: sem apoio, sem estatísticas e sem anúncios', () => {
    expect(existsSync(join(plain.dir, 'support'))).toBe(false);
    for (const file of htmlFiles(plain.dir)) {
      const html = readFileSync(file, 'utf8');
      expect(html).not.toContain('ad-slot');
      expect(html).not.toContain('adsbygoogle');
      expect(html).not.toContain('umami');
      expect(html).not.toContain('support/');
      expect(html).not.toContain('google-adsense-account');
      if (html.includes('id="pt-config"')) expect(html).toContain('"analytics":null,"ads":null');
    }
    expect(existsSync(join(plain.dir, 'ads.txt'))).toBe(false);
    expect(visibleText(plain.read('privacy/index.html'))).toContain(PRIVACY_PAGE.statsOff.pt);
    expect(visibleText(plain.read('en/privacy/index.html'))).toContain(PRIVACY_PAGE.adsOff.en);
  });

  it('com contas configuradas: apoio no rodapé e em /support/, estatísticas descritas e anúncios só nos guias', () => {
    for (const l of SITE_LANGS) {
      const support = full.read(`${l === 'pt' ? '' : l + '/'}support/index.html`);
      expect(support).toContain('href="https://buymeacoffee.com/pacetake"');
      expect(visibleText(support)).toContain(SUPPORT_PAGE.button[l].replace('{platform}', 'Buy Me a Coffee'));
      const home = full.read(`${l === 'pt' ? '' : l + '/'}index.html`);
      expect(home).toContain(`>${UI.support[l]}</a>`);
      expect(home).not.toContain('ad-slot');
      const privacy = full.read(`${l === 'pt' ? '' : l + '/'}privacy/index.html`);
      expect(privacy).toContain('data-consent-box="analytics"');
      expect(privacy).toContain('data-consent-box="ads"');
      expect(visibleText(privacy)).toContain(PRIVACY_PAGE.statsBasis.optout[l].replace('{months}', '6').replace(/\*\*/g, ''));
    }
    for (const page of full.res.pages) {
      for (const l of SITE_LANGS) {
        const html = full.read(`${page.paths[l]}index.html`);
        expect(html.includes('class="ad-slot"'), `${page.id} ${l}`).toBe(page.kind === 'guide');
        expect(html).toContain('"analytics":{"siteId":"6f1c0f7e-1b2a-4c3d-9e8f-0a1b2c3d4e5f","endpoint":"https://cloud.umami.is/api/send","mode":"optout"}');
      }
    }
    // o anúncio fica depois do conteúdo e do convite final, nunca colado ao botão da ferramenta
    const guide = full.read('guias/dji-mimo-dados-do-relogio/index.html');
    expect(guide.indexOf('class="ad-slot"')).toBeGreaterThan(guide.lastIndexOf('cta-block'));
    expect(visibleText(full.read('privacy/index.html'))).toContain('privacidade@example.com');
  });

  it('só o ID do editor do AdSense: verificação do site (meta tag e ads.txt), sem nenhum anúncio', () => {
    const verify = build(config({ ads: { client: 'ca-pub-1234567890123456', slot: '' } }));
    expect(verify.read('ads.txt')).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
    for (const page of verify.res.pages) {
      for (const l of SITE_LANGS) {
        const html = verify.read(`${page.paths[l]}index.html`);
        expect(html).toContain('<meta name="google-adsense-account" content="ca-pub-1234567890123456"/>');
        expect(html).not.toContain('ad-slot');
        expect(html).toContain('"ads":null');
      }
    }
    expect(visibleText(verify.read('privacy/index.html'))).toContain(PRIVACY_PAGE.adsOff.pt);
    expect(full.read('ads.txt')).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
  });

  it('nome da plataforma de apoio pelo endereço', () => {
    expect(platformName('https://buymeacoffee.com/pacetake')).toBe('Buy Me a Coffee');
    expect(platformName('https://www.buymeacoffee.com/x')).toBe('Buy Me a Coffee');
    expect(platformName('https://ko-fi.com/x')).toBe('Ko-fi');
    expect(platformName('https://apoia.se/x')).toBe('Apoia.se');
    expect(platformName('https://exemplo.org/apoio')).toBe('exemplo.org');
  });

  it('páginas em inglês e espanhol não vazam português', () => {
    const PT_ONLY = /[ãõçâêôà]|\b(você|não|arquivo|horário|relógio|gravação)\b/i;
    for (const page of plain.res.pages) {
      for (const l of ['en', 'es'] as const) {
        const text = visibleText(plain.read(`${page.paths[l]}index.html`));
        const hit = text.match(new RegExp(`.{0,40}(${PT_ONLY.source}).{0,40}`, 'i'));
        expect(hit?.[0] ?? null, `${page.id} ${l}`).toBeNull();
      }
    }
  });

  it('todo texto do site existe nos três idiomas, com as mesmas variáveis e marcações', () => {
    const bad: string[] = [];
    const walk = (v: unknown, path: string) => {
      if (!v || typeof v !== 'object') return;
      const o = v as Record<string, unknown>;
      const keys = Object.keys(o).sort().join(',');
      if (keys === 'en,es,pt') {
        const vals = SITE_LANGS.map((l) => o[l]);
        if (vals.some((x) => typeof x !== 'string' || !x.trim())) { bad.push(`${path}: vazio`); return; }
        const sig = (s: string) => [[...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(','), (s.match(/\*\*/g) ?? []).length, (s.match(/`/g) ?? []).length, (s.match(/\]\(/g) ?? []).length].join('|');
        if (new Set((vals as string[]).map(sig)).size !== 1) bad.push(`${path}: variáveis ou marcações diferentes`);
        return;
      }
      for (const [k, x] of Object.entries(o)) walk(x, `${path}.${k}`);
    };
    walk({ HOME, COMPAT_PAGE, PRIVACY_PAGE, SUPPORT_PAGE, NOT_FOUND, UI, GUIDES }, 'site');
    expect(bad).toEqual([]);
  });

  it('a matriz pública mostra a mesma situação do app, por editor', () => {
    for (const l of SITE_LANGS) {
      const html = plain.read(`${l === 'pt' ? '' : l + '/'}compatibility/index.html`);
      for (const e of COMPAT) {
        const card = html.slice(html.indexOf(`id="${e.destination}"`));
        expect(card.length, e.destination).toBeGreaterThan(0);
        // o texto do rótulo vem do app (traduzido em entries.ts)
        expect(card).toMatch(/class="pill (success|warn|neutral|error)"/);
        expect(COMPAT_LABEL[e.status].length).toBeGreaterThan(0);
      }
      expect(html).toContain(COMPAT_PAGE.lead[l]);
    }
    const pt = visibleText(plain.read('compatibility/index.html'));
    for (const e of COMPAT) expect(pt).toContain(COMPAT_LABEL[e.status]);
    // teste real registrado aparece com data e versão
    expect(pt).toContain('0.2.0');
  });

  it('os guias dos editores trazem as observações do app, sem repetir a alternativa da matriz', () => {
    for (const g of GUIDES.filter((x) => x.dest)) {
      const html = visibleText(plain.read(`guias/${g.slug.pt}/index.html`));
      const e = COMPAT.find((x) => x.destination === g.dest)!;
      if (e.workaround) expect(html, g.id).not.toContain(e.workaround);
      const items = [...plain.read(`guias/${g.slug.pt}/index.html`).matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
      expect(new Set(items).size, g.id).toBe(items.length);
    }
  });

  it('a ferramenta em /app/ aponta para o site com links relativos (http ou https); fora dele, para o domínio', () => {
    expect(sitePageUrl('en', 'compatibility', siteBase({ protocol: 'http:', pathname: '/app/' }))).toBe('../en/compatibility/');
    expect(sitePageUrl('pt', 'home', siteBase({ protocol: 'https:', pathname: '/sub/app/index.html' }))).toBe('../');
    expect(siteBase({ protocol: 'file:', pathname: '/home/x/PaceTake.html' })).toBe(SITE);
    expect(siteBase({ protocol: 'http:', pathname: '/' })).toBe(SITE);
    expect(siteBase(undefined)).toBe(SITE);
  });

  it('o guia do horário usa a captura do Insta360 copiada para o site', () => {
    const html = plain.read('guias/horario-original-do-video/index.html');
    const img = html.match(/href="(\.\.\/\.\.\/assets\/insta360-informacoes-do-arquivo\.[0-9a-f]{10}\.jpg)"/);
    expect(img).not.toBeNull();
    expect(existsSync(join(plain.dir, 'guias/horario-original-do-video', img![1]))).toBe(true);
    expect(html).not.toContain('/src/assets/');
  });

  it('caminhos relativos funcionam na raiz e em subpastas', () => {
    expect(relPath('', 'app/')).toBe('app/');
    expect(relPath('', '')).toBe('./');
    expect(relPath('en/', '')).toBe('../');
    expect(relPath('en/guides/x/', 'assets/a.css')).toBe('../../../assets/a.css');
  });
});
