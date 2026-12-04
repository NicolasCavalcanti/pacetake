// Fluxo completo no computador, começando sem destino e sem FIT (caso relatado: o diagnóstico precisa abrir).
import { chromium } from 'playwright-core';
import { readdirSync, mkdirSync, readFileSync } from 'node:fs';
const S = process.env.SAMPLES_DIR || '/tmp/samples';
const OUT = process.env.SHOTS || '/tmp/shots';
mkdirSync(OUT, { recursive: true });
const theme = process.env.THEME || 'light';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ locale: process.env.LOCALE || 'pt-BR', timezoneId: 'America/Sao_Paulo', viewport: { width: 1280, height: 1000 }, colorScheme: theme, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const requests = [];
page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) requests.push(r.url()); });
await page.goto('file://' + process.cwd() + '/dist-single/index.html');
const shot = (n) => page.screenshot({ path: `${OUT}/${theme}-${n}.png`, fullPage: true });
const must = async (cond, msg) => { if (!(await cond)) throw new Error('Falhou: ' + msg); };
const needs = page.locator('#next-needs');

// 1. Só os vídeos: sem destino e sem FIT o diagnóstico tem de abrir
const vids = readdirSync(S).filter((f) => !f.endsWith('.fit')).map((f) => `${S}/${f}`);
await page.setInputFiles('#vid-any', vids);
await page.waitForTimeout(500);
await shot('1-arquivos');
console.log('arquivos, pendências:', await needs.innerText());
await page.getByRole('button', { name: 'Ver diagnóstico' }).click();
await page.getByRole('heading', { name: 'Confira os horários.' }).waitFor();

// 2. Tentar sincronizar mostra o que falta, com botões
await page.getByRole('button', { name: 'Sincronizar' }).click();
await must(needs.evaluate((el) => el.classList.contains('attempted')), 'lista do que falta em destaque');
await shot('2a-faltando');
console.log('diagnóstico, pendências:', await needs.innerText());
await needs.getByRole('button', { name: 'Escolher destino' }).click();
await must(page.evaluate(() => document.activeElement?.id === 'dest-select'), 'foco no seletor de destino');
await page.selectOption('#dest-select', 'mimo');
await page.locator('#sec-activity input[type=file]').setInputFiles(`${S}/Zepp20261128114129.fit`);
await page.waitForSelector('#sec-activity >> text=Zepp20261128114129.fit');
// o horário lido fica editável; trocar e depois aplicar o fuso em lote mantém o que foi digitado
await page.locator('.clip-item', { hasText: 'DJI_20261128121500_0002' }).click();
// filmagem original por clipe (RF-05): só o clipe gravado a 120 qps mostra o aviso, e nenhuma pergunta vale para todos
await must(page.locator('#clip-editor').innerText().then((t) => t.includes('Confira se este é o arquivo original da câmera.') && t.includes('Gravação a 120 qps')), 'aviso de câmera lenta no clipe a 120 qps');
await must(page.getByText('Os vídeos são os originais da câmera?').count().then((n) => n === 0), 'sem pergunta global de filmagem');
await page.getByPlaceholder(/HH:MM:SS/).fill('121505');
// só o fuso falta nos clipes DJI (metadado = nome do arquivo)
await page.getByRole('button', { name: /Usar o fuso registrado na atividade/ }).first().click();
await page.getByRole('button', { name: 'Aplicar', exact: true }).click();
await must(page.locator('.clip-item', { hasText: 'DJI_20261128121500_0002' }).innerText().then((t) => t.includes('12:15:05')), 'horário trocado mantido no lote');
// cópia da galeria: data do arquivo é só sugestão, com a orientação aberta
await page.locator('.clip-item', { hasText: '20261128_120000.mp4' }).click();
await page.getByText('Confira o início deste vídeo.').waitFor();
await must(page.locator('#clip-editor .phone-shot').count().then((n) => n === 2), 'ilustrações abertas');
await must(page.locator('#clip-editor').innerText().then((t) => t.includes('não na galeria do celular')), 'instrução da galeria');
await shot('2c-galeria');
await page.locator('#clip-editor').getByRole('button', { name: /Usar o fuso registrado na atividade/ }).click();
await page.getByRole('button', { name: 'Aplicar horário' }).click();
// clipe já resolvido: o dia continua editável
await page.locator('.clip-item', { hasText: 'DJI_20261128114126_0001' }).click();
await must(page.locator('#clip-editor').innerText().then((t) => !t.includes('Confira se este é o arquivo original')), 'sem aviso de filmagem no clipe sem sinais');
await page.getByRole('button', { name: 'Alterar data ou horário' }).click();
await must(page.getByPlaceholder('DD/MM/AAAA').inputValue().then((v) => v === '28/11/2026'), 'dia editável no clipe resolvido');
await page.getByRole('button', { name: 'Cancelar' }).click();
// clipe sem metadados: data, horário, fuso e duração, sem clicar em Aplicar horário
await page.locator('.clip-item', { hasText: 'clipe_celular' }).click();
await page.getByPlaceholder('DD/MM/AAAA').fill('28112026');
await page.getByPlaceholder(/HH:MM:SS/).fill('124000');
await must(page.locator('.seconds-hint').isVisible(), 'aviso de segundos em 00 sem nome original');
// nome original colado preenche data e hora com segundos
await page.locator('#original-name input').fill('VID_20261128_124012_00_009.insv');
await must(page.getByPlaceholder('DD/MM/AAAA').inputValue().then((v) => v === '28/11/2026'), 'data lida do nome original');
await must(page.getByPlaceholder(/HH:MM:SS/).inputValue().then((v) => v === '12:40:12'), 'hora com segundos lida do nome original');
await must(page.locator('.seconds-hint').count().then((n) => n === 0), 'aviso de segundos some com segundos lidos');
// ajuda com a captura real do app Insta360 (Informações do arquivo)
await page.locator('#clip-editor .time-help').getByRole('button', { name: 'Insta360', exact: true }).click();
await must(page.locator('#clip-editor .real-shot-svg').isVisible(), 'captura real do app Insta360 na ajuda');
await page.locator('#clip-editor .time-help').screenshot({ path: `${OUT}/${theme}-2d-ajuda-insta360.png` });
await page.locator('#clip-editor label.field', { hasText: 'Fuso da gravação' }).locator('select').selectOption('America/Sao_Paulo');
await page.getByPlaceholder('mm:ss ou segundos').fill('2:00');
await shot('2b-manual');
await page.locator('.clip-item').nth(0).click();
await page.locator('.clip-item', { hasText: 'clipe_celular' }).click();
await must(page.getByPlaceholder(/HH:MM:SS/).inputValue().then((v) => v === '12:40:12'), 'rascunho guardado ao trocar de clipe');
await shot('2-diagnostico');
await page.getByRole('button', { name: 'Sincronizar' }).click();
await page.getByRole('heading', { name: 'Coloque os dados no tempo certo.' }).waitFor();
await must(page.locator('.clip-item', { hasText: 'clipe_celular' }).count().then((n) => n === 1), 'horário digitado aplicado ao continuar');
await shot('3-sincronizacao');
console.log('sincronização, pendências:', await needs.innerText().catch(() => '(nenhuma)'));
// autoriza o parcial pela lista
await needs.getByRole('button', { name: 'Gerar com os dados disponíveis' }).first().click();
// o clipe a 120 qps fica fora da geração até a pessoa confirmar que é o original
await must(needs.innerText().then((t) => /0002\S*: tem sinais de vídeo editado ou com velocidade alterada\. Fica fora da geração se não confirmar\./.test(t)), 'pendência de filmagem só do clipe a 120 qps');
await needs.getByRole('button', { name: 'É o arquivo original' }).click();
await must(needs.innerText().catch(() => '').then((t) => !t.includes('tem sinais de vídeo editado')), 'confirmação registrada');
await page.getByRole('button', { name: 'Revisar e gerar' }).click();
await page.getByRole('button', { name: /^Gerar .*FIT/ }).click();
await page.waitForSelector('text=FIT gerado, com a estrutura validada.');
await page.waitForTimeout(500);
await shot('4-resultado');
const dl = page.waitForEvent('download');
await page.getByRole('button', { name: 'Baixar tudo (ZIP)' }).click();
const d = await dl; await d.saveAs(`${OUT}/${d.suggestedFilename()}`);
console.log('zip', d.suggestedFilename());
const dl2 = page.waitForEvent('download');
await page.getByRole('button', { name: 'Baixar FIT' }).first().click();
const d2 = await dl2; await d2.saveAs(`${OUT}/${d2.suggestedFilename()}`);
console.log('fit', d2.suggestedFilename());
// Insta360 App: FIT com GPX alternativo, ambos no ZIP
await page.locator('.page-head select').selectOption('insta360-app');
await page.getByRole('button', { name: /^Gerar (novamente|.*FIT)/ }).click();
await page.waitForSelector('text=FIT gerado, com a estrutura validada, e GPX alternativo.');
const dl3 = page.waitForEvent('download');
await page.getByRole('button', { name: 'Baixar GPX (alternativa)' }).first().click();
const d3 = await dl3; await d3.saveAs(`${OUT}/${d3.suggestedFilename()}`);
await must(Promise.resolve(d3.suggestedFilename().endsWith('_video_insta360app.gpx') || d3.suggestedFilename().endsWith('_video_insta360app_parcial.gpx')), 'GPX alternativo baixado');
const dl4 = page.waitForEvent('download');
await page.getByRole('button', { name: 'Baixar tudo (ZIP)' }).click();
const d4 = await dl4; const zp = `${OUT}/${d4.suggestedFilename()}`; await d4.saveAs(zp);
const { default: JSZip } = await import('jszip');
const names = Object.keys((await JSZip.loadAsync(readFileSync(zp))).files);
console.log('zip insta360', names);
await must(Promise.resolve(names.some((n) => n.endsWith('.gpx')) && names.filter((n) => n.endsWith('.fit')).length === names.filter((n) => n.endsWith('.gpx')).length), 'ZIP com um GPX por FIT');
await must(page.getByText('Se o app recusar o .fit, repita o passo anterior com o .gpx').count().then((n) => n === 1), 'instrução do GPX no passo a passo');
await shot('5-resultado-insta360');
console.log('statuses', await page.locator('.pill').allInnerTexts());
// sucesso sem prometer importação (RF-06): cada FIT gerado fica como "falta testar" até a pessoa responder
await must(page.getByText('Falta testar no Insta360 App').count().then((n) => n >= 1), 'importação ainda não confirmada');
console.log('errors', errors);
console.log('external requests', requests);
// RNF-01: nada sai do navegador e a página não registra erros
await must(Promise.resolve(requests.length === 0), 'nenhuma requisição externa');
await must(Promise.resolve(errors.length === 0), 'sem erros na página');
await browser.close();
