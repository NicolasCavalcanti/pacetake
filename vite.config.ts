import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Build normal: o app vai para dist/app/ (rota estática /app/) e o site público é gerado em dist/ por
// scripts/build-site.mjs. Build "single": um único HTML com tudo dentro (artefato e testes ponta a ponta).
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const site = (env.VITE_SITE_URL || 'https://getpacetake.com').trim().replace(/\/+$/, '');
  /** Endereço canônico da ferramenta, para buscadores não indexarem cópias. */
  const appHead: Plugin = {
    name: 'pacetake-app-head',
    transformIndexHtml: (html) => html.replace('</head>', `    <link rel="canonical" href="${site}/app/" />\n  </head>`),
  };
  return {
    plugins: [react(), ...(single ? [viteSingleFile()] : [appHead])],
    base: './',
    build: { outDir: single ? 'dist-single' : 'dist/app', emptyOutDir: true },
    worker: { format: 'es' },
    test: { environment: 'node' },
  };
});
