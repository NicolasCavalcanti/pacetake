// Celular e acessibilidade (RF-11): o fluxo inteiro a 320 e a 390 px, em português, inglês e espanhol.
// Em cada etapa confere: sem rolagem lateral nem conteúdo cortado, alvos de toque de 44 px, etapa atual por
// nome e progresso, foco no título ao trocar de etapa e a lista de clipes como lista com botão no item.
// Os marcadores de clipe na linha do tempo são um atalho de ponteiro; a lista de clipes faz o mesmo com alvos grandes.
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
const S = process.env.SAMPLES_DIR || '/tmp/samples';
const OUT = process.env.SHOTS || '/tmp/shots';
mkdirSync(OUT, { recursive: true });
const URL = 'file://' + process.cwd() + '/dist-single/index.html';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const must = async (cond, msg) => { if (!(await cond)) throw new Error('Falhou: ' + msg); };

// textos de cada idioma a partir da própria tabela de traduções do app
const ROWS = new Map(readFileSync('src/i18n/entries.ts', 'utf8').split('\n').filter((l) => /^ {2}\[.*\],$/.test(l))
  .map((l) => { const r = JSON.parse(l.trim().slice(0, -1)); return [r[0], r]; }));
const IDX = { pt: 0, en: 1, es: 2 };
const L = (pt, lang, vars = {}) => {
  const r = ROWS.get(pt);
  if (!r) throw new Error('Sem tradução: ' + pt);
  return r[IDX[lang]].replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
};
const prefix = (s) => new RegExp('^' + s.split('{')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

/** Sem rolagem lateral, nada cortado nas bordas, controles com pelo menos 44 × 44 px e nenhuma palavra partida. */
async function layout(page, where) {
  const r = await page.evaluate(() => {
    const W = window.innerWidth;
    const out = { overflow: document.documentElement.scrollWidth - W, cut: [], small: [], broken: [] };
    const visible = (el) => {
      const s = getComputedStyle(el);
      if (s.visibility === 'hidden' || s.display === 'none') return false;
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.height > 0;
    };
    const label = (el) => (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    for (const el of document.querySelectorAll('header button, header select, nav.steps button, main button, main a, main input, main select, main textarea, main h1, main h2, main h3, main p, main li, main label, main summary')) {
      if (!visible(el) || el.closest('.tl, .sr-only, svg') || el.matches('input[type=file]')) continue;
      const b = el.getBoundingClientRect();
      if (b.left < -1 || b.right > W + 1) out.cut.push(`${el.tagName.toLowerCase()} "${label(el)}" [${Math.round(b.left)}, ${Math.round(b.right)}]`);
    }
    for (const el of document.querySelectorAll('.btn, select, input:not([type=checkbox]):not([type=radio]):not([type=file]), summary, nav.steps button, .clip-item')) {
      if (!visible(el) || el.closest('.sr-only')) continue;
      const b = el.getBoundingClientRect();
      const isButton = el.matches('.btn, nav.steps button');
      if (b.height < 43.5 || (isButton && b.width < 43.5)) out.small.push(`${el.tagName.toLowerCase()} "${label(el)}" ${Math.round(b.width)}×${Math.round(b.height)}`);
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
  const bad = [];
  if (r.overflow > 0) bad.push(`rolagem lateral de ${r.overflow} px`);
  if (r.cut.length) bad.push(`cortado: ${r.cut.join('; ')}`);
  if (r.small.length) bad.push(`alvo menor que 44 px: ${r.small.join('; ')}`);
  if (r.broken.length) bad.push(`palavra partida no meio: ${[...new Set(r.broken)].join(', ')}`);
  if (bad.length) throw new Error(`Falhou (${where}): ${bad.join(' | ')}`);
}

const stepNow = async (page, lang, n, name) => {
  const txt = await page.locator('.steps-now').innerText();
  await must(Promise.resolve(txt.includes(L('Etapa {n} de {total}', lang, { n, total: 3 })) && txt.includes(L(name, lang))), `etapa ${n} por nome (${txt.replace(/\n/g, ' ')})`);
};
const titleFocused = (page) => page.evaluate(() => document.activeElement?.tagName === 'H1');

const LOCALE = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' };
for (const lang of ['pt', 'en', 'es']) {
  for (const width of [320, 390]) {
    const tag = `${lang}-${width}`;
    const ctx = await browser.newContext({ locale: LOCALE[lang], timezoneId: 'America/Sao_Paulo', viewport: { width, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    const needs = page.locator('#next-needs');
    const footer = page.locator('.footer-bar');

    // 1. Adicionar arquivos
    await stepNow(page, lang, 1, 'Adicionar arquivos');
    await page.getByRole('radio', { name: /DJI Mimo/ }).click();
    await page.setInputFiles('#fit-in', `${S}/Zepp20261128114129.fit`);
    await page.waitForSelector('.file-card.activity');
    await page.setInputFiles('#vid-any', [`${S}/DJI_20261128114126_0001_D.MP4`, `${S}/DJI_20261128114126_0001_D.LRF`]);
    await page.waitForTimeout(400);
    await must(page.locator('ul.clip-list > li.file-card').count().then((n) => n === 1), 'arquivos em lista');
    await layout(page, `${tag} arquivos`);

    // 2. Conferir sincronização
    await footer.getByRole('button', { name: L('Conferir sincronização', lang) }).click();
    await page.getByRole('heading', { name: L('Confira a sincronização.', lang) }).waitFor();
    await must(titleFocused(page), `${tag}: foco no título da conferência`);
    await stepNow(page, lang, 2, 'Conferir sincronização');
    await must(page.locator('ul.clip-list > li > button.clip-item[aria-current="true"]').count().then((n) => n === 1), `${tag}: lista de clipes com botão no item e o selecionado marcado`);
    await layout(page, `${tag} conferência`);
    if (width === 320) await page.screenshot({ path: `${OUT}/a11y-${tag}-2-conferencia.png`, fullPage: true });
    await footer.getByRole('button', { name: L('Gerar arquivos', lang) }).click();
    await must(needs.getAttribute('role').then((r) => r === 'alert'), `${tag}: o que falta é anunciado`);
    await needs.getByRole('button', { name: L('Escolher o fuso', lang) }).click();
    await page.waitForTimeout(500);
    await must(page.evaluate(() => !!document.activeElement?.closest('#bulk-zone')), `${tag}: foco no campo de fuso`);
    await page.locator('#bulk-zone').getByRole('button', { name: prefix(L('Usar o fuso registrado na atividade ({off})', lang)) }).click();
    await page.locator('#bulk-zone').getByRole('button', { name: L('Aplicar', lang), exact: true }).click();
    await page.locator('#clip-sync').waitFor();
    await layout(page, `${tag} sincronização do clipe`);
    if (width === 320) await page.screenshot({ path: `${OUT}/a11y-${tag}-2b-sincronizacao.png`, fullPage: true });

    // 3. Baixar e usar (a última pendência resolvida continua o avanço)
    await needs.getByRole('button', { name: L('Gerar com os dados disponíveis', lang) }).click();
    await page.getByRole('heading', { name: L('Baixe e use os arquivos.', lang) }).waitFor();
    await page.getByText(L('FIT gerado, com a estrutura validada.', lang)).first().waitFor();
    await must(titleFocused(page), `${tag}: foco no título do resultado`);
    await stepNow(page, lang, 3, 'Baixar e usar');
    await layout(page, `${tag} resultado`);
    if (width === 320) await page.screenshot({ path: `${OUT}/a11y-${tag}-3-resultado.png`, fullPage: true });
    if (errors.length) throw new Error(`Falhou (${tag}): erros na página: ${errors.join(' | ')}`);
    console.log(tag, 'ok');
    await ctx.close();
  }
}
await browser.close();
