// Gera o site público (início, guias, compatibilidade, privacidade) em dist/, ao lado do app em dist/app/.
// O gerador é TypeScript/React (src/site/build.tsx): o Vite o carrega com as mesmas variáveis VITE_* do build.
import { runnerImport } from 'vite';
import { resolve } from 'node:path';

const root = process.cwd();
const { module } = await runnerImport(resolve(root, 'src/site/build.tsx'), { root, mode: process.env.MODE || 'production', logLevel: 'warn' });
const out = resolve(root, process.env.SITE_OUT || 'dist');
const res = module.buildSite(out, module.siteConfigFromEnv(), root);
const html = res.files.filter((f) => f.endsWith('.html')).length;
console.log(`site: ${html} páginas HTML e ${res.files.length - html} outros arquivos em ${out}`);
