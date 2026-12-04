# PaceTake

**Sua atividade, no tempo do vídeo.** Sincronização de dados para vídeos esportivos.

App web (MVP, P0) que transforma uma atividade FIT em um arquivo FIT derivado por gravação de vídeo,
já com o ajuste de horário aplicado, para uso no **DJI Mimo**, no **Insta360 App** ou no **Insta360 Studio**.
Todo o processamento acontece no navegador: nenhum arquivo, rota ou horário é enviado.

Disponível em **português**, **inglês** e **espanhol**. O idioma segue o do navegador (português, inglês ou
espanhol; qualquer outro abre em inglês) e pode ser trocado no topo da página. A escolha fica salva no navegador.
As datas aparecem sempre como DD/MM/AAAA.

## Fluxo

1. **Arquivos** — destino, FIT da atividade, vídeos (MP4, MOV, INSV; LRV/LRF são agrupados) ou cadastro manual.
2. **Diagnóstico** — período, pausas, intervalos sem amostras, indicadores; aviso por clipe quando os metadados ou o
   nome sugerem vídeo editado, reexportado, em câmera lenta ou timelapse (só esse clipe pede confirmação);
   início do vídeo lido automaticamente dos metadados (RF05 v1.2), pedindo só data, hora HH:MM:SS, fuso ou duração que faltarem, com "Editar horário".
   Sem o nome original da câmera (cópia da galeria, que no Android chega como `1000263193.mp4`, ou cadastro manual),
   a pessoa pode colar o nome original (`VID_AAAAMMDD_HHMMSS…` ou `DJI_AAAAMMDDHHMMSS…`) para preencher data e hora
   com segundos: o app Insta360 mostra só hora e minuto, e em clipes curtos poucos segundos de erro impedem o casamento.
3. **Sincronização** — linha do tempo, ajuste global Δ, exceção por clipe, conferência de um acontecimento
   (prévia de vídeo opcional), cobertura e consentimento para arquivo parcial.
4. **Resultado** — geração em Web Worker com cancelamento, validação interna, FIT individual, ZIP com relatório
   e manifesto, instruções por destino e retorno opcional por destino (local, sem envio). "FIT validado" quer dizer
   estrutura conferida; o clipe fica como "falta testar" até a pessoa dizer se funcionou no editor. A falha de um
   clipe aparece só nele e não impede os outros. Para Insta360 App e Studio,
   cada clipe também ganha um GPX alternativo (posição, altitude, horário, FC, cadência e temperatura).

## Convenção de ajuste (RN03)

Δ = horário da câmera − horário da atividade, no mesmo acontecimento. Janela no FIT: `[C − Δ, C + D − Δ)`.
Horário no derivado: `t + Δ`. A geração parte sempre do FIT original, então trocar o destino e gerar de novo
nunca aplica o ajuste duas vezes. Para o Insta360 Studio (sem correção de horário própria) o arquivo já chega ajustado.

## Desenvolvimento

```bash
npm install
npm run dev            # servidor local
npm test               # testes do motor (cenários CA01–CA17 aplicáveis, MP4, agrupamento, fusos)
npm run build          # build estático em dist/
npm run build:single   # um único index.html em dist-single/ (abre direto no navegador, inclusive offline)
```

Teste ponta a ponta (Chrome instalado): `SAMPLES_DIR=/tmp/samples npx vitest run scripts/make-samples.test.ts`
e depois `SAMPLES_DIR=/tmp/samples node scripts/e2e.mjs` (computador), `scripts/e2e-mobile.mjs` (celular) e
`scripts/e2e-i18n.mjs` (detecção do idioma, troca no meio do fluxo e telas, relatório e ZIP em inglês e espanhol
sem texto em português). Os testes ponta a ponta falham com erro na página ou com qualquer requisição externa.

No GitHub, `.github/workflows/pages.yml` roda tipos, testes de unidade e os três testes ponta a ponta (Chrome) em
toda alteração. A publicação no GitHub Pages só acontece no `main` e só depois que tudo passa.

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
- `src/ui/*` — interface em 4 etapas com a identidade PaceTake (tokens em `src/styles.css`). Os gráficos da
  sincronização reduzem as amostras à largura da tela (mínimo e máximo por faixa, em `src/ui/spark.ts`), sem
  alterar os dados usados na geração.
- `src/config.ts` — endereço público do site e integrações opcionais, todas desligadas sem configuração.
- `src/i18n/` — idiomas. O texto-fonte é o português: `t('texto')` devolve a tradução do idioma atual, com
  variáveis `{assim}`; `tk('texto')` marca textos guardados em dados, traduzidos ao exibir. As traduções ficam em
  `entries.ts` (português, inglês, espanhol). Mensagens já guardadas no estado são retraduzidas por `tx()` quando o
  idioma muda. O teste `src/i18n/__tests__/i18n.test.ts` falha se algum texto usado no código não tiver tradução.
- `src/assets/insta360-informacoes-do-arquivo.jpg` — captura do app Insta360 (Android, tela Informações do arquivo), cedida
  pelo dono do projeto, recortada e sem EXIF; as marcações ficam em SVG em `src/ui/TimeHelp.tsx`.

## Compatibilidade e homologação

Nenhum destino está homologado ainda. O Insta360 App está em teste (Android, Insta360 X5); o DJI Mimo e o
Insta360 Studio ainda não tiveram importação real. A situação de cada destino fica em `src/core/compat.ts`, que o
app mostra na escolha do destino e no resultado, e os testes ficam registrados em
[docs/HOMOLOGACAO.md](docs/HOMOLOGACAO.md). Para testar, siga o [roteiro](docs/ROTEIRO_DE_TESTE.md).

Um destino só vira "homologado" com importação real aceita e indicadores conferidos no começo, no meio e no fim
do vídeo. A validação interna do FIT não conta como homologação.
