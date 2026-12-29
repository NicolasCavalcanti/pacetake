# PaceTake

**Sua atividade, no tempo do vídeo.** Sincronização de dados para vídeos esportivos.

App web que transforma uma atividade FIT em um arquivo FIT derivado por gravação de vídeo, já com o ajuste de
horário aplicado, para uso no **DJI Mimo**, no **Insta360 App** ou no **Insta360 Studio**. Todo o processamento
acontece no navegador: nenhum arquivo, rota ou horário é enviado.

No ar em **[getpacetake.com](https://getpacetake.com/)**: o site público (início, guias, compatibilidade,
privacidade, sobre, contato e termos) fica na raiz e a ferramenta, em [`/app/`](https://getpacetake.com/app/).

Disponível em **português**, **inglês** e **espanhol**. O idioma segue o do navegador (português, inglês ou
espanhol; qualquer outro abre em inglês) e pode ser trocado no topo da página. A escolha fica salva no navegador.
As datas aparecem sempre como DD/MM/AAAA.

## Fluxo

A jornada tem três etapas. Com horários completos e confiáveis, a segunda só pede uma conferência rápida.

1. **Adicionar arquivos** — destino, FIT da atividade, vídeos (MP4, MOV, INSV; LRV/LRF são agrupados) ou cadastro
   manual de um clipe sem o arquivo. Arquivos em formato não aceito são listados com o que usar no lugar.
2. **Conferir sincronização** — resumo da atividade (detalhes técnicos recolhidos), linha do tempo no relógio da
   atividade, lista de clipes e o clipe selecionado. Só o clipe com pendência abre o formulário de início, que pede
   apenas a data, a hora HH:MM:SS, o fuso ou a duração que faltarem; os outros mostram a sincronização (cobertura,
   gráfico, indicadores, conferência de um acontecimento e exceção de ajuste). O fuso que falta em vários clipes é
   informado uma vez só. Sem o nome original da câmera (cópia da galeria, que no Android chega como
   `1000263193.mp4`, ou cadastro manual), dá para colar o nome original (`VID_AAAAMMDD_HHMMSS…` ou
   `DJI_AAAAMMDDHHMMSS…`) e preencher data e hora com segundos: o app Insta360 mostra só hora e minuto, e em clipes
   curtos poucos segundos de erro impedem o casamento. Cada pendência aparece com o clipe, a causa, se impede seguir
   e um botão que resolve (sem metadados, fuso ausente, cópia da galeria, origens divergentes, sem correspondência,
   cobertura parcial, sinais de vídeo editado e câmera que o editor talvez não abra).
3. **Baixar e usar** — os arquivos são gerados ao abrir a etapa (Web Worker com cancelamento), com validação
   interna, FIT individual, ZIP com relatório e manifesto, instruções por destino e retorno opcional por destino
   (local, sem envio). "FIT validado" quer dizer estrutura conferida; o clipe fica como "falta testar" até a pessoa
   dizer se funcionou no editor. A falha de um clipe aparece só nele e não impede os outros. Para Insta360 App e
   Studio, cada clipe também ganha um GPX alternativo (posição, altitude, horário, FC, cadência e temperatura).

No celular, a navegação mostra a etapa atual por nome e o progresso; botões, seletores e itens recolhíveis têm pelo
menos 44 px; ao trocar de etapa, o foco vai para o título.

## Convenção de ajuste (RN03)

Δ = horário da câmera − horário da atividade, no mesmo acontecimento. Janela no FIT: `[C − Δ, C + D − Δ)`.
Horário no derivado: `t + Δ`. A geração parte sempre do FIT original, então trocar o destino e gerar de novo
nunca aplica o ajuste duas vezes. Para o Insta360 Studio (sem correção de horário própria) o arquivo já chega ajustado.

## Desenvolvimento

```bash
npm install
npm run dev            # servidor local
npm test               # testes de unidade (motor, regras de horário, traduções, site, estatísticas)
npm run build          # site público em dist/ e a ferramenta em dist/app/ (configuração de .env.production)
npm run preview:site   # serve dist/ localmente
npm run build:single   # só a ferramenta, num único index.html em dist-single/ (abre direto no navegador, offline)
```

Teste ponta a ponta (Chrome instalado): `SAMPLES_DIR=/tmp/samples npx vitest run scripts/make-samples.test.ts`
e depois `SAMPLES_DIR=/tmp/samples node scripts/e2e.mjs` (computador), `scripts/e2e-mobile.mjs` (celular) e
`scripts/e2e-i18n.mjs` (detecção do idioma, troca no meio do fluxo e telas, relatório e ZIP em inglês e espanhol
sem texto em português) e `scripts/e2e-a11y.mjs` (fluxo inteiro a 320 e 390 px nos três idiomas, sem rolagem
lateral nem conteúdo cortado, alvos de 44 px e foco no título). Os testes ponta a ponta falham com erro na página
ou com qualquer requisição externa. Depois de `npm run build`, `node scripts/e2e-site.mjs` testa o site: todas as
páginas a 320 e 1280 px servidas numa subpasta, troca de idioma, convite para a ferramenta, 404 e sitemap; e,
num build de teste com estatísticas, apoio e anúncios ligados, que só saem os eventos previstos, sem dados do
projeto, que desligar as estatísticas funciona e que os anúncios só carregam depois de permitidos.

No GitHub, `.github/workflows/pages.yml` roda tipos, testes de unidade e os cinco testes ponta a ponta (Chrome) em
toda alteração. A publicação no GitHub Pages só acontece no `main` e só depois que tudo passa.

## Site, estatísticas, apoio e anúncios

- O site é gerado no build (`scripts/build-site.mjs` carrega `src/site/build.tsx` pelo Vite e renderiza React em
  HTML estático): português na raiz, inglês em `/en/` e espanhol em `/es/`, com hreflang, canonical, Open Graph,
  `sitemap.xml`, `robots.txt` e `404.html`. Os links são relativos, então o site funciona na raiz do domínio ou
  numa subpasta. Os textos ficam em `src/site/content.ts` e `src/site/guides.ts`, nos três idiomas.
- Estatísticas anônimas (Umami), sem cookies e só no domínio oficial: contam por padrão, com opção de desligar
  no rodapé da ferramenta e na página de privacidade, e respeitam o Global Privacy Control. Eventos e cálculos
  em [docs/METRICAS.md](docs/METRICAS.md).
- Apoio voluntário (Buy Me a Coffee) e AdSense (só nos guias e só depois de a pessoa permitir; nunca na
  ferramenta) ficam desligados até a conta ser configurada. Passo a passo em
  [docs/CONFIGURACAO.md](docs/CONFIGURACAO.md).

## Estrutura

- `src/core/fit.ts` — leitura e diagnóstico do FIT (Garmin FIT JavaScript SDK).
- `src/core/engine.ts` — janela, cobertura, temporizador, geração do derivado e validação. O cabeçalho sai como
  protocolo FIT 1.0 (o SDK em JavaScript grava um byte fora do padrão) e velocidade e altitude vão também nos
  campos antigos de 16 bits, lidos por apps que ignoram os campos "enhanced".
- `src/core/gpx.ts` — GPX 1.1 alternativo, com os mesmos horários do FIT e extensão TrackPointExtension v1.
- `src/core/mp4.ts` — leitura progressiva de metadados MP4/MOV/INSV por `Blob.slice`.
- `src/core/naming.ts` — reconhecimento de nomes DJI/Insta360 e agrupamento de lentes e prévias.
- `src/core/destinations.ts` — perfis dos destinos (indicadores esperados, instruções, observações).
- `src/core/compat.ts` — situação de homologação de cada destino e testes reais registrados.
- `src/core/report.ts` — relatório legível.
- `src/ui/*` — interface em 3 etapas com a identidade PaceTake (tokens em `src/styles.css`): `StepFiles`,
  `StepCheck` (que usa `ClipTimeEditor` para o início e `ClipSync` para a sincronização) e `StepResult`. As
  pendências de cada etapa, com causa, prioridade e ação, ficam em `src/ui/project.ts` (`needsFor`). Os gráficos da
  sincronização reduzem as amostras à largura da tela (mínimo e máximo por faixa, em `src/ui/spark.ts`), sem
  alterar os dados usados na geração.
- `src/config.ts` — endereço público do site e integrações opcionais, todas desligadas sem configuração.
- `src/analytics/` — estatísticas anônimas e envio opcional do retorno do editor, com lista fechada de eventos.
- `src/site/` — gerador do site público: textos (`content.ts`, `guides.ts`), páginas (`render.tsx`), build
  (`build.tsx`), estilo (`site.css`) e o script das páginas (`client.js`: estatísticas, escolhas de privacidade
  e anúncios).
- `src/i18n/` — idiomas. O texto-fonte é o português: `t('texto')` devolve a tradução do idioma atual, com
  variáveis `{assim}`; `tk('texto')` marca textos guardados em dados, traduzidos ao exibir. As traduções ficam em
  `entries.ts` (português, inglês, espanhol). Mensagens já guardadas no estado são retraduzidas por `tx()` quando o
  idioma muda. O teste `src/i18n/__tests__/i18n.test.ts` falha se algum texto usado no código não tiver tradução.
- `src/assets/insta360-informacoes-do-arquivo.jpg` — captura do app Insta360 (Android, tela Informações do arquivo), cedida
  pelo dono do projeto, recortada e sem EXIF; as marcações ficam em SVG em `src/ui/TimeHelp.tsx`.

## Compatibilidade e homologação

Nenhum destino está homologado ainda. O Insta360 App (Android, Insta360 X5) e o DJI Mimo (Android, DJI Osmo Nano)
estão em teste; o Insta360 Studio ainda não teve importação real. No Mimo, o painel de dados precisa do clipe
aberto pelo álbum da câmera: segundo a ajuda da DJI, um vídeo já exportado pelo Mimo muda de hora e os dados
deixam de casar. A situação de cada destino fica em `src/core/compat.ts`, que o
app mostra na escolha do destino e no resultado, e os testes ficam registrados em
[docs/HOMOLOGACAO.md](docs/HOMOLOGACAO.md). Para testar, siga o [roteiro](docs/ROTEIRO_DE_TESTE.md).

Um destino só vira "homologado" com importação real aceita e indicadores conferidos no começo, no meio e no fim
do vídeo. A validação interna do FIT não conta como homologação.
