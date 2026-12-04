// Celular: um clipe que só precisa do fuso e começa 3 s antes da atividade.
// Testa avançar pela lista do que falta: Escolher o fuso (campo único) e Gerar com os dados disponíveis,
// que continua sozinho para Baixar e usar. Sem sinais de edição, nenhuma pergunta sobre a filmagem.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const S = process.env.SAMPLES_DIR || '/tmp/samples';
const OUT = process.env.SHOTS || '/tmp/shots';
mkdirSync(OUT, { recursive: true });
const theme = process.env.THEME || 'light';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ locale: process.env.LOCALE || 'pt-BR', timezoneId: 'America/Sao_Paulo', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: theme, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('file://' + process.cwd() + '/dist-single/index.html');
const shot = (n) => page.screenshot({ path: `${OUT}/m-${theme}-${n}.png`, fullPage: true });
const view = (n) => page.screenshot({ path: `${OUT}/m-${theme}-${n}-tela.png` });
const must = async (cond, msg) => { if (!(await cond)) throw new Error('Falhou: ' + msg); };
const needs = page.locator('#next-needs');
const footer = page.locator('.footer-bar');

await page.getByRole('radio', { name: /DJI Mimo/ }).click();
await page.setInputFiles('#fit-in', `${S}/Zepp20261128114129.fit`);
await page.waitForSelector('text=Zepp20261128114129.fit');
await page.setInputFiles('#vid-any', [`${S}/DJI_20261128114126_0001_D.MP4`, `${S}/DJI_20261128114126_0001_D.LRF`]);
await page.waitForTimeout(400);
await shot('1-arquivos');
await footer.getByRole('button', { name: 'Conferir sincronização' }).click();
await page.getByRole('heading', { name: 'Confira a sincronização.' }).waitFor();
// etapa atual por nome e progresso (RF-11)
await must(page.locator('.steps-now').innerText().then((t) => t.includes('Etapa 2 de 3') && t.includes('Conferir sincronização')), 'etapa atual por nome no celular');
await view('2-conferencia-topo');
await footer.getByRole('button', { name: 'Gerar arquivos' }).click();
await page.waitForTimeout(600);
await view('2a-faltando');
console.log('pendências:', await needs.innerText());
// só falta o fuso: o botão leva ao campo único, já com o foco nele
await needs.getByRole('button', { name: 'Escolher o fuso' }).click();
await page.waitForTimeout(600);
await must(page.evaluate(() => !!document.activeElement?.closest('#bulk-zone')), 'foco no campo de fuso');
await page.locator('#bulk-zone').getByRole('button', { name: /Usar o fuso registrado na atividade/ }).click();
await page.locator('#bulk-zone').getByRole('button', { name: 'Aplicar', exact: true }).click();
await must(page.getByRole('button', { name: 'É o arquivo original' }).count().then((n) => n === 0), 'sem pergunta de filmagem para clipe sem sinais');
await page.locator('#clip-sync').waitFor();
await shot('3-sincronizacao');
await view('3a-parcial');
console.log('pendências:', await needs.innerText());
// a última pendência resolvida continua o avanço pedido
await needs.getByRole('button', { name: 'Gerar com os dados disponíveis' }).click();
await page.getByRole('heading', { name: 'Baixe e use os arquivos.' }).waitFor();
await page.waitForSelector('text=FIT gerado, com a estrutura validada.');
await must(page.locator('.steps-now').innerText().then((t) => t.includes('Etapa 3 de 3') && t.includes('Baixar e usar')), 'etapa 3 por nome');
await shot('4-resultado');
const dl = page.waitForEvent('download');
await page.getByRole('button', { name: 'Baixar FIT' }).first().click();
const d = await dl; await d.saveAs(`${OUT}/${d.suggestedFilename()}`);
console.log('fit', d.suggestedFilename());
await must(Promise.resolve(d.suggestedFilename().includes('parcial')), 'arquivo parcial');
console.log('errors', errors);
await must(Promise.resolve(errors.length === 0), 'sem erros na página');
await browser.close();
