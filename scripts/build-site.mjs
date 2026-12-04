// Gera o site público (início, guias, compatibilidade, privacidade) em dist/, ao lado do app em dist/app/.
// O gerador é TypeScript/React (src/site/build.tsx): o Vite o carrega com as mesmas variáveis VITE_* do build.
import { loadEnv, runnerImport } from 'vite';
import { resolve } from 'node:path';

const root = process.cwd();
const mode = process.env.MODE || 'production';
// O runnerImport não lê os arquivos .env (usa envDir: false), só as variáveis do ambiente. Carregamos aqui os
// mesmos arquivos do build do app (.env, .env.production…), com a mesma prioridade: o que já está no ambiente vence.
for (const [key, value] of Object.entries(loadEnv(mode, root, 'VITE_'))) process.env[key] = value;
const { module } = await runnerImport(resolve(root, 'src/site/build.tsx'), { root, mode, logLevel: 'warn' });
const out = resolve(root, process.env.SITE_OUT || 'dist');
const res = module.buildSite(out, module.siteConfigFromEnv(), root);
const html = res.files.filter((f) => f.endsWith('.html')).length;
console.log(`site: ${html} páginas HTML e ${res.files.length - html} outros arquivos em ${out}`);
