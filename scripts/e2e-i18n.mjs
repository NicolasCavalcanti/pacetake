// Idiomas: detecção pelo navegador, troca no seletor (e retradução do que já estava na tela),
// escolha salva, e o fluxo completo em inglês e espanhol sem texto em português.
import { chromium } from 'playwright-core';
import { readdirSync, mkdirSync, readFileSync } from 'node:fs';
const S = process.env.SAMPLES_DIR || '/tmp/samples';
const OUT = process.env.SHOTS || '/tmp/shots';
mkdirSync(OUT, { recursive: true });
const URL = 'file://' + process.cwd() + '/dist-single/index.html';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const must = async (cond, msg) => { if (!(await cond)) throw new Error('Falhou: ' + msg); };

// Palavras que só existem em português (as que coincidem com inglês ou espanhol ficam de fora).
const PT_ONLY = {
  en: /(?<!\p{L})(não|você|arquivos?|horários?|clipes?|atividade|vídeos?|dados|gerar|confira|fuso|duração|sincronização|diagnóstico|selecione|escolha|informe|falta|ajuste|registros|pausas?|gravação|câmera|celular|galeria|nenhuma?|também|até|sem|com|para|uma|dos|das|ao|em|que|seu|sua|lido|pronto)(?!\p{L})/giu,
  es: /(?<!\p{L})(não|você|arquivos?|horários?|clipes?|atividade|dados|gerar|confira|fuso|duração|sincronização|selecione|escolha|gravação|câmera|celular|nenhuma?|também|até|após|sem|com|uma|ao|em|seu|sua|lido|pronto|ainda|aqui|já|só)(?!\p{L})/giu,
};
/** Texto da página (inclusive o que está recolhido), sem nomes de arquivo e sem o seletor de idioma. */
const pageText = (page) => page.evaluate(() => {
  const root = document.querySelector('.app').cloneNode(true);
  root.querySelector('#lang')?.remove();
  return root.textContent;
});
const leaks = (text, lang) => [...new Set((text.replace(/\S*[._/]\S*/g, ' ').match(PT_ONLY[lang]) ?? []).map((w) => w.toLowerCase()))];
const noLeaks = async (page, lang, where) => {
  const found = leaks(await pageText(page), lang);
  if (found.length) throw new Error(`Português na tela (${lang}, ${where}): ${found.join(', ')}`);
};

// 1. Detecção pelo idioma do navegador
for (const [locale, want] of [['en-US', 'en'], ['es-AR', 'es'], ['pt-PT', 'pt'], ['fr-FR', 'en']]) {
  const ctx = await browser.newContext({ locale });
  const page = await ctx.newPage();
  await page.goto(URL);
  const lang = await page.evaluate(() => document.documentElement.lang);
  await must(Promise.resolve(lang.startsWith(want)), `${locale} abre em ${want} (abriu ${lang})`);
  console.log(locale, '→', lang, '·', await page.title());
  await ctx.close();
}

// 2. Fluxo completo em inglês, troca para espanhol no meio e no fim
const ctx = await browser.newContext({ locale: 'en-US', timezoneId: 'America/Sao_Paulo', viewport: { width: 1280, height: 1000 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(URL);
const shot = (n) => page.screenshot({ path: `${OUT}/i18n-${n}.png`, fullPage: true });
const needs = page.locator('#next-needs');
const footer = page.locator('.footer-bar');

await page.getByRole('heading', { name: 'Bring activity and video together.' }).waitFor();
await page.getByRole('radio', { name: /Insta360 App/ }).click();
const vids = readdirSync(S).filter((f) => !f.endsWith('.fit')).map((f) => `${S}/${f}`);
await page.setInputFiles('#vid-any', vids);
await page.setInputFiles('#fit-in', `${S}/Zepp20261128114129.fit`);
await page.waitForSelector('.file-card.activity');
await page.waitForTimeout(400);
await noLeaks(page, 'en', 'arquivos');
await shot('en-1-files');

// troca para espanhol: o aviso de arquivos agrupados (já guardado) também muda
const noticeEn = await page.locator('#sec-vid .notice').first().innerText();
await page.selectOption('#lang', 'es');
await page.getByRole('heading', { name: 'Junta actividad y vídeo.' }).waitFor();
const noticeEs = await page.locator('#sec-vid .notice').first().innerText();
await must(Promise.resolve(noticeEn !== noticeEs && /agruparon/.test(noticeEs)), `aviso retraduzido (${noticeEs})`);
await must(page.evaluate(() => document.documentElement.lang === 'es'), 'html lang=es');
await noLeaks(page, 'es', 'archivos');
await page.selectOption('#lang', 'en');

await footer.getByRole('button', { name: 'Check sync' }).click();
await page.getByRole('heading', { name: 'Check the sync.' }).waitFor();
await page.locator('#bulk-zone').getByRole('button', { name: /Use the time zone recorded in the activity/ }).click();
await page.locator('#bulk-zone').getByRole('button', { name: 'Apply', exact: true }).click();
// cópia da galeria: motivo guardado em inglês; em espanhol, retraduzido
await page.locator('.clip-item', { hasText: '20261128_120000.mp4' }).click();
await page.getByText("Check this video's start.").waitFor();
await must(page.locator('#clip-editor').innerText().then((t) => t.includes('not in the phone gallery')), 'ajuda em inglês');
await noLeaks(page, 'en', 'diagnóstico');
await shot('en-2-diagnosis');
await page.selectOption('#lang', 'es');
await page.getByText('Comprueba el inicio de este vídeo.').waitFor();
await must(page.locator('#clip-editor').innerText().then((t) => t.includes('Este archivo no tiene el nombre original de la cámara')), 'motivo guardado retraduzido');
await noLeaks(page, 'es', 'diagnóstico');
await shot('es-2-diagnostico');
await page.selectOption('#lang', 'en');
await page.locator('#clip-editor').getByRole('button', { name: /Use the time zone recorded in the activity/ }).click();
await page.getByRole('button', { name: 'Apply time' }).click();
// clipe sem metadados, com o nome original colado
await page.locator('.clip-item', { hasText: 'clipe_celular' }).click();
await page.locator('#original-name input').fill('VID_20261128_124012_00_009.insv');
await must(page.getByPlaceholder('DD/MM/YYYY').inputValue().then((v) => v === '28/11/2026'), 'data lida do nome original');
await page.locator('#clip-editor .time-help').getByRole('button', { name: 'Insta360', exact: true }).click();
await must(page.locator('#clip-editor .real-shot-svg').isVisible(), 'captura do Insta360');
await page.locator('#clip-editor .time-help').screenshot({ path: `${OUT}/i18n-en-2d-help-insta360.png` });
await page.selectOption('#lang', 'es');
await page.locator('#clip-editor .time-help').screenshot({ path: `${OUT}/i18n-es-2d-ayuda-insta360.png` });
await page.selectOption('#lang', 'en');
await page.locator('#clip-editor label.field', { hasText: 'Recording time zone' }).locator('select').selectOption('America/Sao_Paulo');
await page.getByPlaceholder('mm:ss or seconds').fill('2:00');
await page.locator('.clip-item', { hasText: 'DJI_20261128114126_0001' }).click();
await page.locator('#clip-sync').waitFor();
await noLeaks(page, 'en', 'conferência');
await shot('en-3-sync');
// a lista do que falta, com causa e ação, também em espanhol
await page.selectOption('#lang', 'es');
await page.getByRole('heading', { name: 'Revisa la sincronización.' }).waitFor();
await must(needs.innerText().then((t) => t.includes('Generar con los datos disponibles') && t.includes('Es el archivo original')), 'pendências em espanhol');
await noLeaks(page, 'es', 'conferência');
await shot('es-3-revision');
await page.selectOption('#lang', 'en');
await needs.getByRole('button', { name: 'Generate with the available data' }).first().click();
await needs.getByRole('button', { name: 'It is the original file' }).click();
await footer.getByRole('button', { name: 'Generate files' }).click();
await page.waitForSelector('text=FIT generated, with its structure validated, and an alternative GPX.');
await page.waitForTimeout(400);
for (const d of await page.locator('.result-row details').all()) await d.evaluate((el) => { el.open = true; });
await noLeaks(page, 'en', 'resultado');
await shot('en-4-result');

// ZIP e relatório em inglês
const dl = page.waitForEvent('download');
await page.getByRole('button', { name: 'Download all (ZIP)' }).click();
const d = await dl; const zp = `${OUT}/i18n-${d.suggestedFilename()}`; await d.saveAs(zp);
const { default: JSZip } = await import('jszip');
const zip = await JSZip.loadAsync(readFileSync(zp));
const report = await zip.file('pacetake_report.txt')?.async('string');
await must(Promise.resolve(!!report && report.startsWith('PaceTake — FIT file preparation report')), 'relatório em inglês no ZIP');
const repLeaks = leaks(report, 'en');
await must(Promise.resolve(repLeaks.length === 0), `relatório sem português (${repLeaks.join(', ')})`);
console.log('zip en', Object.keys(zip.files).filter((n) => !n.endsWith('.fit') && !n.endsWith('.gpx')));

// resultado em espanhol: verificações vindas da geração (guardadas em inglês) retraduzidas
await page.selectOption('#lang', 'es');
await page.getByRole('heading', { name: 'Descarga y usa los archivos.' }).waitFor();
await noLeaks(page, 'es', 'resultado');
const checksEs = await page.locator('.result-row .checks').first().innerText();
await must(Promise.resolve(/Firma FIT/.test(checksEs) && !/FIT signature/.test(checksEs)), `verificações retraduzidas (${checksEs.split('\n')[0]})`);
await shot('es-4-resultado');
const dl2 = page.waitForEvent('download');
await page.getByRole('button', { name: 'Informe', exact: true }).click();
const d2 = await dl2;
await must(Promise.resolve(d2.suggestedFilename() === 'informe_pacetake.txt'), `relatório em espanhol (${d2.suggestedFilename()})`);
const repEs = readFileSync(await d2.path(), 'utf8');
const repEsLeaks = leaks(repEs, 'es');
await must(Promise.resolve(repEs.startsWith('PaceTake — Informe de preparación de archivos FIT') && repEsLeaks.length === 0), `relatório em espanhol sem português (${repEsLeaks.join(', ')})`);

// escolha salva: recarregar mantém o espanhol, mesmo com o navegador em inglês
await page.reload();
await page.getByRole('heading', { name: 'Junta actividad y vídeo.' }).waitFor();
console.log('recarregado em', await page.evaluate(() => document.documentElement.lang), '·', await page.title());

// celular: o seletor cabe no topo
const mob = await browser.newContext({ locale: 'es-ES', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mp = await mob.newPage();
await mp.goto(URL);
await mp.locator('header.top').screenshot({ path: `${OUT}/i18n-es-mobile-top.png` });
const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
await must(Promise.resolve(!overflow), 'sem rolagem lateral no celular');
await mob.close();

console.log('errors', errors);
await must(Promise.resolve(errors.length === 0), 'sem erros na página');
await browser.close();
