// Site público e privacidade na rede (RF-12 a RF-17, RNF-01, CA-18 a CA-20).
//
// Parte 1, o site como foi gerado em dist/ (npm run build), servido numa subpasta (/sub/) para provar que os
// caminhos relativos funcionam fora da raiz: todas as páginas a 320 e 1280 px sem rolagem lateral, sem erros e
// sem nenhuma requisição externa; troca de idioma, convite para a ferramenta, 404 e sitemap.
//
// Parte 2, um build de teste com todas as contas ligadas (estatísticas, apoio e anúncios), servido como se fosse
// o domínio oficial: o fluxo completo na ferramenta manda só eventos previstos, sem nomes de arquivo, horários
// ou coordenadas; desligar na página de privacidade para os envios; anúncios só carregam depois de permitidos.
import { chromium } from 'playwright-core';
import { loadEnv } from 'vite';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';

const ROOT = process.cwd();
const DIST = resolve(ROOT, 'dist');
const S = process.env.SAMPLES_DIR || '/tmp/samples';
const OUT = process.env.SHOTS || '/tmp/shots';
mkdirSync(OUT, { recursive: true });
const must = (cond, msg) => { if (!cond) throw new Error('Falhou: ' + msg); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' };

/** Arquivo de dist/ para um caminho do site (pasta → index.html); null se não existir. */
function fileFor(dir, path) {
  const f = normalize(join(dir, decodeURIComponent(path)));
  if (!f.startsWith(dir)) return null;
  if (existsSync(f) && statSync(f).isDirectory()) return existsSync(join(f, 'index.html')) ? join(f, 'index.html') : null;
  return existsSync(f) ? f : null;
}

// --- Parte 1 -------------------------------------------------------------------------------------------
must(existsSync(join(DIST, 'index.html')) && existsSync(join(DIST, 'app/index.html')), 'rode npm run build antes (dist/ e dist/app/)');
// o site gerado usa a configuração de .env.production, a mesma da ferramenta
const PROD = loadEnv('production', ROOT, 'VITE_');
const homeHtml = readFileSync(join(DIST, 'index.html'), 'utf8');
const site = (PROD.VITE_SITE_URL || 'https://getpacetake.com').trim().replace(/\/+$/, '');
must(homeHtml.includes(`<link rel="canonical" href="${site}/"/>`), `canonical de .env.production (${site})`);
must(homeHtml.includes('google-adsense-account') === Boolean(PROD.VITE_ADSENSE_CLIENT) && existsSync(join(DIST, 'ads.txt')) === Boolean(PROD.VITE_ADSENSE_CLIENT),
  'verificação do AdSense segue .env.production');
if (PROD.VITE_ADSENSE_CLIENT) must(readFileSync(join(DIST, 'ads.txt'), 'utf8').includes(PROD.VITE_ADSENSE_CLIENT.replace(/^ca-/, '')), 'ads.txt com o ID do editor');
must(homeHtml.includes('"analytics":null') === !PROD.VITE_ANALYTICS_SITE_ID, 'estatísticas do site seguem .env.production');
must(!homeHtml.includes('ad-slot') && !homeHtml.includes('adsbygoogle'), 'nenhum anúncio na página inicial');

const PREFIX = '/sub/';
const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (!path.startsWith(PREFIX)) { res.writeHead(404); return res.end(); }
  const rel = path.slice(PREFIX.length);
  if (rel && !extname(rel) && !rel.endsWith('/') && existsSync(join(DIST, rel))) { res.writeHead(301, { Location: path + '/' }); return res.end(); }
  const f = fileFor(DIST, rel);
  if (!f) { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); return res.end(await readFile(join(DIST, '404.html'))); }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(await readFile(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const BASE = ORIGIN + PREFIX;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

/** Sem rolagem lateral, nada cortado, botões com 44 px e nenhuma palavra partida no meio. */
async function layout(page, where) {
  const r = await page.evaluate(() => {
    const W = innerWidth;
    const out = { overflow: document.documentElement.scrollWidth - W, cut: [], small: [], broken: [] };
    for (const el of document.querySelectorAll('h1, h2, h3, p, li, a, .btn, td, th, dt, dd, figure')) {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || el.closest('.sr-only, .table-wrap, svg')) continue;
      const b = el.getBoundingClientRect();
      if (b.width && (b.left < -1 || b.right > W + 1)) out.cut.push(`${el.tagName} "${(el.textContent || '').trim().slice(0, 30)}"`);
    }
    for (const el of document.querySelectorAll('.btn, .lang-switch a, .guide-list a')) {
      const s = getComputedStyle(el);
      if (s.display === 'none' || el.closest('.sr-only')) continue;
      const b = el.getBoundingClientRect();
      if (b.width && (b.height < 43.5 || b.width < 43.5)) out.small.push(`"${(el.textContent || '').trim().slice(0, 20)}" ${Math.round(b.width)}×${Math.round(b.height)}`);
    }
    // palavra comum partida no meio por falta de espaço (ex.: "Atividad/e"); nomes de arquivo e códigos podem quebrar
    for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); w.nextNode();) {
      const n = w.currentNode;
      const el = n.parentElement;
      if (!el || el.closest('script, style, code, svg, .sr-only')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || s.overflowWrap === 'anywhere' || s.wordBreak === 'break-all') continue;
      for (const m of n.textContent.matchAll(/\p{L}{4,}/gu)) {
        const range = document.createRange();
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((x) => x.width > 0);
        if (rects.length > 1 && Math.abs(rects[0].top - rects[rects.length - 1].top) > 2) out.broken.push(m[0]);
      }
    }
    return out;
  });
  must(r.overflow <= 0, `${where}: rolagem lateral de ${r.overflow} px`);
  must(r.cut.length === 0, `${where}: cortado ${r.cut.slice(0, 5).join('; ')}`);
  must(r.small.length === 0, `${where}: alvo pequeno ${r.small.join('; ')}`);
  must(r.broken.length === 0, `${where}: palavra partida ${r.broken.join(', ')}`);
}

const pages = new Set([BASE, BASE + 'en/', BASE + 'es/']);
const queue = [...pages];
const ctxA = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const external = [];
// a tag do Google está no HTML; aqui (fora do domínio oficial) ela é simulada e não pode enviar nada
await ctxA.route('https://www.googletagmanager.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
const GTM_URL = PROD.VITE_GTM_ID ? `https://www.googletagmanager.com/gtm.js?id=${PROD.VITE_GTM_ID}` : '';
ctxA.on('request', (r) => { const u = r.url(); if (u !== GTM_URL && !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u); });
const pa = await ctxA.newPage();
const errors = [];
pa.on('pageerror', (e) => errors.push(e.message));
pa.on('console', (m) => { if (m.type() === 'error') errors.push(`${pa.url()}: ${m.text()}`); });
let visited = 0;
while (queue.length) {
  const url = queue.shift();
  const resp = await pa.goto(url, { waitUntil: 'load' });
  must(resp && resp.status() === 200, `${url} respondeu ${resp && resp.status()}`);
  visited++;
  for (const width of [1280, 320]) {
    await pa.setViewportSize({ width, height: 900 });
    await layout(pa, `${url.slice(BASE.length) || '/'} a ${width} px`);
  }
  const links = await pa.$$eval('a[href]', (as) => as.map((a) => a.href));
  for (const l of links) {
    const u = new URL(l);
    u.hash = ''; u.search = '';
    const s = u.toString();
    if (s.startsWith(BASE) && !s.startsWith(BASE + 'app/') && !/\.(xml|txt|png|jpg|svg)$/.test(s) && !pages.has(s)) { pages.add(s); queue.push(s); }
  }
}
console.log(`páginas visitadas: ${visited}`);
must(visited >= 24, `esperava 24 páginas ou mais (início, 5 guias, compatibilidade e privacidade × 3 idiomas), visitou ${visited}`);
await pa.setViewportSize({ width: 1280, height: 900 });
await pa.goto(BASE);
await pa.screenshot({ path: `${OUT}/site-inicio.png`, fullPage: true });

// troca de idioma leva à mesma página no outro idioma
await pa.goto(BASE + 'guias/horario-original-do-video/');
await pa.locator('.site-head .lang-switch').getByRole('link', { name: 'EN' }).click();
await pa.waitForURL(BASE + 'en/guides/original-recording-time/');
must((await pa.getAttribute('html', 'lang')) === 'en', 'guia em inglês');

// o convite abre a ferramenta no idioma da página, com os links do rodapé para o site
await pa.goto(BASE + 'en/');
await pa.locator('.hero').getByRole('link', { name: 'Open PaceTake' }).click();
await pa.waitForURL(BASE + 'app/?lang=en');
await pa.locator('nav.steps ol').getByRole('button', { name: /Add files/ }).waitFor();
must((await pa.getAttribute('html', 'lang')) === 'en', 'ferramenta em inglês');
// links do rodapé relativos ao próprio site (funcionam em http e https e na subpasta), em outra aba
const foot = await pa.$$eval('.foot-links a', (as) => as.map((a) => [a.href, a.getAttribute('target')]));
must(foot.map(([h]) => h).join() === [BASE + 'en/#guides', BASE + 'en/compatibility/', BASE + 'en/privacy/'].join() && foot.every(([, t]) => t === '_blank'), `rodapé da ferramenta: ${JSON.stringify(foot)}`);
await pa.screenshot({ path: `${OUT}/site-app-en.png` });

// endereço inexistente: o servidor responde com a 404 (a página em si é conferida na parte 2, servida na raiz)
const nf = await ctxA.request.get(BASE + 'nao-existe/');
must(nf.status() === 404 && (await nf.text()).includes('Página não encontrada'), '404');

// sitemap: cada endereço existe em dist/
const sm = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.slice(1));
must(locs.length >= 25 && locs.every((p) => fileFor(DIST, p)), `sitemap: ${locs.filter((p) => !fileFor(DIST, p)).join(', ')}`);

if (GTM_URL) {
  await pa.goto(BASE);
  must(await pa.evaluate((id) => window['ga-disable-' + id] === true, PROD.VITE_GA_ID) && !(await pa.locator('[data-ga-ask]').isVisible()), 'Google Analytics desligado fora do domínio oficial');
}
must(errors.length === 0, `erros nas páginas: ${errors.join(' | ')}`);
must(external.length === 0, `requisições externas sem contas configuradas: ${external.join(', ')}`);
await ctxA.close();
server.close();
console.log('parte 1 ok: site, idiomas, convite, 404 e sitemap, sem requisição externa');

// --- Parte 2 -------------------------------------------------------------------------------------------
const SITE_ID = '6f1c0f7e-1b2a-4c3d-9e8f-0a1b2c3d4e5f';
const TMP = mkdtempSync(join(tmpdir(), 'pacetake-contas-'));
const env = {
  ...process.env, VITE_SITE_URL: 'https://getpacetake.com', VITE_ANALYTICS_SITE_ID: SITE_ID, VITE_SUPPORT_URL: 'https://buymeacoffee.com/pacetake',
  VITE_ADSENSE_CLIENT: 'ca-pub-1234567890123456', VITE_ADSENSE_SLOT: '1234567890', VITE_GTM_ID: 'GTM-TEST123', VITE_GA_ID: 'G-TEST123', SITE_OUT: TMP,
};
execFileSync('npx', ['vite', 'build', '--outDir', join(TMP, 'app'), '--emptyOutDir', '--logLevel', 'error'], { env, stdio: 'inherit' });
execFileSync('node', ['scripts/build-site.mjs'], { env, stdio: 'inherit' });

const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', acceptDownloads: true });
const sends = [];
const adsRequests = [];
const gtmRequests = [];
const unexpected = [];
await ctx.route('**/*', async (route) => {
  const u = new URL(route.request().url());
  if (u.hostname === 'getpacetake.com') {
    const f = fileFor(TMP, u.pathname.slice(1));
    // como o GitHub Pages: a 404.html para qualquer endereço que não existe
    if (!f) return route.fulfill({ status: 404, contentType: TYPES['.html'], body: await readFile(join(TMP, '404.html')) });
    return route.fulfill({ status: 200, contentType: TYPES[extname(f)] || 'application/octet-stream', body: await readFile(f) });
  }
  if (u.hostname === 'cloud.umami.is' && u.pathname === '/api/send') {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' } });
    sends.push(JSON.parse(route.request().postData() || '{}'));
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  }
  if (u.hostname === 'pagead2.googlesyndication.com') { adsRequests.push(u.toString()); return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }); }
  if (u.hostname === 'www.googletagmanager.com') {
    gtmRequests.push(u.toString());
    // imita o Google Analytics: cria os cookies no domínio se a permissão já estiver dada
    return route.fulfill({ status: 200, contentType: 'text/javascript', body: "(function(){function mk(){if(window['ga-disable-G-TEST123'])return;document.cookie='_ga=GA1.1.1.1; path=/; domain=.getpacetake.com';document.cookie='_ga_TEST=GS1; path=/; domain=.getpacetake.com'}var l=window.dataLayer,p=l.push;function on(a){if(a[0]==='consent'&&a[2].analytics_storage==='granted')mk()}l.forEach(on);l.push=function(a){on(a);return p.apply(l,arguments)}})();" });
  }
  unexpected.push(u.toString());
  return route.abort();
});
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const names = () => sends.map((s) => s.payload.name ?? 'pageview');
const waitSends = async (n) => { for (let i = 0; i < 40 && sends.length < n; i++) await page.waitForTimeout(100); };

// início: uma visita, contada por padrão (modo optout), com só o caminho da página
await page.goto('https://getpacetake.com/');
await waitSends(1);
must(names().join() === 'pageview' && sends[0].payload.url === '/' && sends[0].payload.website === SITE_ID, `visita no início: ${JSON.stringify(sends)}`);

// ferramenta: fluxo completo
await page.goto('https://getpacetake.com/app/?lang=pt');
const footer = page.locator('.footer-bar');
const needs = page.locator('#next-needs');
must(await page.locator('.foot-links').getByRole('link', { name: /Apoie o PaceTake/ }).getAttribute('href') === 'https://buymeacoffee.com/pacetake', 'apoio no rodapé');
must((await page.locator('.foot-links').innerText()).includes('Estatísticas anônimas: ativadas'), 'estatísticas ligadas no rodapé');
await page.getByRole('radio', { name: /DJI Mimo/ }).click();
await page.setInputFiles('#fit-in', `${S}/Zepp20261128114129.fit`);
await page.waitForSelector('text=Zepp20261128114129.fit');
await page.setInputFiles('#vid-any', [`${S}/DJI_20261128114126_0001_D.MP4`, `${S}/DJI_20261128114126_0001_D.LRF`]);
await page.waitForTimeout(400);
await footer.getByRole('button', { name: 'Conferir sincronização' }).click();
await page.getByRole('heading', { name: 'Confira a sincronização.' }).waitFor();
await footer.getByRole('button', { name: 'Gerar arquivos' }).click();
await needs.getByRole('button', { name: 'Escolher o fuso' }).click();
await page.locator('#bulk-zone').getByRole('button', { name: /Usar o fuso registrado na atividade/ }).click();
await page.locator('#bulk-zone').getByRole('button', { name: 'Aplicar', exact: true }).click();
await needs.getByRole('button', { name: 'Gerar com os dados disponíveis' }).click();
await page.getByRole('heading', { name: 'Baixe e use os arquivos.' }).waitFor();
await page.waitForSelector('text=FIT gerado, com a estrutura validada.');
const dl = page.waitForEvent('download');
await page.getByRole('button', { name: 'Baixar FIT' }).first().click();
await dl;
// retorno do editor: só sai ao tocar em Enviar; depois de "funcionou", o convite discreto de apoio
await page.getByRole('radio', { name: 'Sim, os dados apareceram no tempo certo' }).click();
await page.getByLabel('Versão do app (opcional)').fill('DJI Mimo 2.1.4 no celular da Maria');
await page.getByLabel('Sistema (opcional)').fill('Android 16');
must((await page.locator('.support-line').innerText()).includes('Apoie o PaceTake'), 'apoio depois do funcionou');
await waitSends(7);
const beforeSend = names();
must(!beforeSend.includes('editor_feedback'), 'retorno não sai sem tocar em Enviar');
await page.getByRole('button', { name: 'Enviar retorno anônimo' }).click();
await page.getByText('Retorno enviado. Obrigado!').waitFor();
await waitSends(beforeSend.length + 1);
await page.screenshot({ path: `${OUT}/site-app-retorno.png`, fullPage: true });
console.log('eventos:', names().join(', '));
for (const n of ['flow_start', 'analysis_done', 'clip_diagnosed', 'export_done', 'download', 'editor_feedback']) must(names().includes(n), `evento ${n}`);
const fb = sends.find((s) => s.payload.name === 'editor_feedback').payload.data;
must(JSON.stringify(fb) === JSON.stringify({ v: fb.v, lang: 'pt', dest: 'mimo', answer: 'worked', reason: 'none', os: 'android', editor_version: '2.1.4', device: 'desktop', tracked: 'yes' }), `retorno enviado: ${JSON.stringify(fb)}`);

// nada do projeto sai: só chaves previstas, sem nomes, horários, datas, coordenadas ou hash
const ALLOWED_PAYLOAD = ['website', 'hostname', 'language', 'screen', 'title', 'url', 'referrer', 'name', 'data'];
for (const s of sends) {
  const text = JSON.stringify(s);
  must(Object.keys(s.payload).every((k) => ALLOWED_PAYLOAD.includes(k)), `chave inesperada: ${text}`);
  for (const bad of [/Zepp/i, /DJI_/, /\.fit/i, /\.mp4/i, /Maria/, /20261128/, /2026-11/, /\d{2}:\d{2}/, /-?\d{1,3}\.\d{4,}/, /[0-9a-f]{32,}/i]) must(!bad.test(text.replace(SITE_ID, '')), `dado do projeto no envio (${bad}): ${text}`);
}

// privacidade: desligar para os envios, inclusive na ferramenta
await page.goto('https://getpacetake.com/privacy/');
must((await page.locator('[data-consent-state]').innerText()) === 'ligadas', 'estado ligado na privacidade');
await page.locator('[data-consent-box="analytics"]').getByRole('button', { name: 'Desligar' }).click();
must((await page.locator('[data-consent-state]').innerText()) === 'desligadas', 'estado desligado');
const count = sends.length;
await page.goto('https://getpacetake.com/app/?lang=pt');
await page.goto('https://getpacetake.com/en/');
await page.waitForTimeout(500);
must(sends.length === count, `envio depois de desligar: ${JSON.stringify(sends.slice(count))}`);

// 404 num endereço fundo: estilo, fontes e links carregam a partir da raiz, em qualquer profundidade
const p404 = await ctx.newPage();
const failed404 = [];
p404.on('requestfailed', (r) => failed404.push(r.url()));
p404.on('response', (r) => { if (r.status() >= 400 && r.request().resourceType() !== 'document') failed404.push(`${r.status()} ${r.url()}`); });
const r404 = await p404.goto('https://getpacetake.com/guias/nao/existe/mesmo');
must(r404.status() === 404 && (await p404.locator('h1').first().innerText()) === 'Página não encontrada', '404 servida');
await p404.evaluate(() => document.fonts.ready);
must((await p404.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily)).includes('Manrope'), 'estilo da 404 carregado');
must(failed404.length === 0, `recursos da 404: ${failed404.join(', ')}`);
await p404.locator('section[lang="en"]').getByRole('link', { name: 'Open PaceTake' }).click();
await p404.waitForURL('https://getpacetake.com/app/?lang=en');
await p404.close();

// anúncios: só nos guias, identificados, e só carregam depois de a pessoa permitir
await page.goto('https://getpacetake.com/guias/dados-fora-de-sincronia/');
must(await page.locator('.ad-slot[data-state="ask"]').isVisible(), 'espaço de anúncio pedindo permissão');
must((await page.locator('.ad-slot .ad-label').innerText()).toLowerCase() === 'publicidade', 'anúncio identificado');
await page.waitForTimeout(300);
must(adsRequests.length === 0, 'nenhum anúncio antes de permitir');
await page.screenshot({ path: `${OUT}/site-guia-anuncio.png`, fullPage: true });
await page.locator('.ad-slot').getByRole('button', { name: 'Mostrar anúncios' }).click();
await page.waitForTimeout(300);
must(adsRequests.some((u) => u.includes('adsbygoogle.js?client=ca-pub-1234567890123456')), 'anúncio carrega depois de permitir');
must(await page.locator('.ad-slot ins.adsbygoogle').count() === 1, 'um espaço de anúncio');
await page.goto('https://getpacetake.com/app/?lang=pt');
must(await page.locator('.ad-slot, ins.adsbygoogle').count() === 0, 'nunca anúncio na ferramenta');
await page.goto('https://getpacetake.com/');
must(await page.locator('.ad-slot').count() === 0, 'sem anúncio no início');

// Google Analytics: tag em toda página do site, nunca na ferramenta, com os cookies negados até permitir
const cookies = () => page.evaluate(() => document.cookie);
const consents = () => page.evaluate(() => window.dataLayer.map((a) => [...a]).filter((a) => a[0] === 'consent').map((a) => `${a[1]}:${a[2].analytics_storage}:${a[2].ad_storage ?? ''}`).join());
const disabled = () => page.evaluate(() => window['ga-disable-G-TEST123'] === true);
const ask = page.locator('[data-ga-ask]');
const before = gtmRequests.length;
await page.goto('https://getpacetake.com/app/?lang=pt');
await page.waitForTimeout(300);
must(gtmRequests.length === before && before > 0, 'tag do Google no site e nunca na ferramenta');
must(gtmRequests.every((u) => u === 'https://www.googletagmanager.com/gtm.js?id=GTM-TEST123'), `endereço da tag: ${gtmRequests}`);
for (const [path, width] of [['', 320], ['en/', 320], ['es/', 320], ['', 1280]]) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`https://getpacetake.com/${path}`);
  await layout(page, `pedido do Google Analytics em /${path} a ${width} px`);
  await page.screenshot({ path: `${OUT}/site-google-analytics-${path.replace('/', '') || 'pt'}-${width}.png` });
}
must((await consents()) === 'default:denied:denied' && !(await disabled()) && !(await cookies()).includes('_ga'), `antes de responder: ${await consents()}`);
await ask.getByRole('button', { name: 'Permitir' }).click();
await page.waitForFunction(() => document.cookie.includes('_ga='));
must((await consents()) === 'default:denied:denied,update:granted:' && !(await ask.isVisible()), `permitir: ${await consents()}`);
await page.goto('https://getpacetake.com/privacy/');
must((await consents()) === 'default:granted:denied' && (await page.locator('[data-ga-state]').innerText()) === 'ligadas', 'a permissão vale nas outras páginas');
const box = page.locator('[data-consent-box="google"]');
await box.getByRole('button', { name: 'Desligar' }).click();
must((await disabled()) && !(await cookies()).includes('_ga') && (await page.locator('[data-ga-state]').innerText()) === 'desligadas', 'desligar para os envios e apaga os cookies');
await page.goto('https://getpacetake.com/');
must((await disabled()) && (await consents()) === 'default:denied:denied' && !(await cookies()).includes('_ga') && !(await ask.isVisible()), 'recusa vale nas outras páginas, sem perguntar de novo');
await page.goto('https://getpacetake.com/privacy/');
await Promise.all([page.waitForEvent('load'), box.getByRole('button', { name: 'Ligar', exact: true }).click()]);
await page.waitForFunction(() => document.cookie.includes('_ga='));
must(!(await disabled()), 'ligar de novo volta a contar');
// Global Privacy Control: não pergunta e não envia, mesmo com permissão guardada
const pg = await ctx.newPage();
await pg.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }); localStorage.setItem('pacetake.google', 'granted'); });
await pg.goto('https://getpacetake.com/');
await pg.waitForTimeout(300);
must((await pg.evaluate(() => window['ga-disable-G-TEST123'] === true && window.dataLayer[0][2].analytics_storage === 'denied')) && !(await pg.locator('[data-ga-ask]').isVisible()), 'GPC respeitado');
await pg.close();

must(unexpected.length === 0, `requisições externas inesperadas: ${unexpected.join(', ')}`);
must(errs.length === 0, `erros: ${errs.join(' | ')}`);
await browser.close();
console.log('parte 2 ok: eventos previstos sem dados do projeto, desligar funciona, anúncios só com permissão e fora da ferramenta');
