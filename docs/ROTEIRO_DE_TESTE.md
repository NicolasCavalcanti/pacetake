# Roteiro de teste nos editores

Este roteiro serve para confirmar, com arquivos reais, se o FIT gerado pelo PaceTake é importado e mostra os
dados no tempo certo. O resultado vai para a [matriz de homologação](HOMOLOGACAO.md).

Leva uns 15 minutos por destino. A ordem sugerida começa pelo Insta360 App, que já tem um teste em andamento.

## Antes de começar

- Use a versão publicada em [getpacetake.com/app](https://getpacetake.com/app/) e anote a versão que aparece no rodapé.
- Separe o FIT de uma atividade (até 10 MiB) e pelo menos dois vídeos gravados durante ela, copiados direto da
  câmera, em velocidade normal: um curto (menos de 2 minutos) e um longo (mais de 10 minutos).
- Escolha vídeos com um momento fácil de reconhecer no meio, por exemplo uma parada, uma subida forte ou um sprint.
- Abra os vídeos pelo gerenciador de arquivos, não pela galeria: a galeria do Android troca o nome original
  (`VID_AAAAMMDD_HHMMSS…` ou `DJI_AAAAMMDDHHMMSS…`) por um número, e os segundos do início se perdem.

## 1. Preparar os arquivos no PaceTake

1. Em **Adicionar arquivos**, escolha o destino que vai testar e adicione o FIT e os vídeos.
2. Em **Conferir sincronização**, confira se o início de cada clipe tem data, hora **com segundos** e fuso.
   Compare com o nome original do arquivo.
3. Ainda ali, confira um acontecimento (a parada ou o sprint) no gráfico do clipe. Se o vídeo estiver adiantado
   ou atrasado, ajuste o Δ e anote o valor usado.
4. Toque em **Gerar arquivos**. Em **Baixar e usar**, baixe o `.fit` de cada clipe. No Insta360 App e no Studio,
   guarde também o `.gpx`.
5. Se baixar o ZIP, extraia antes de importar. Os editores não abrem ZIP.

## 2. Importar no editor

### Insta360 App (celular)

1. Abra a gravação original no álbum do app. Em vídeo 360°, faça o reenquadramento (Frame Cut) e siga para Editar.
2. Toque em Stats, depois em Fonte de dados > Arquivos locais, e selecione o `.fit` do clipe.
3. Se o app recusar o arquivo ou disser que os dados não correspondem ao vídeo, anote a mensagem exata e tente o
   `.gpx` do mesmo clipe.

### DJI Mimo (celular)

1. No Mimo, conecte a câmera e toque no ícone do álbum na tela inicial. Abra o clipe pelo álbum da câmera, não
   um vídeo do celular. Um vídeo já exportado pelo Mimo (`dji_export_…_editor.mp4`) não serve: segundo a ajuda
   da DJI, a exportação muda a hora do vídeo e os dados deixam de casar.
2. Em File Info, confira se a data e a hora são as do início da gravação (as mesmas do clipe no PaceTake).
3. Toque em Dashboard e, em Importação de dados, escolha Importar c/ dados esportivos (o item com ícone de pasta).
   Selecione o `.fit` do clipe.
4. Se o Mimo recusar ou não encontrar os dados, anote a mensagem exata, a hora que aparece em File Info e de onde
   o clipe foi aberto (álbum da câmera ou do celular).

### Insta360 Studio (computador, versão 5.7.6 ou mais recente)

1. Abra a gravação original. Os arquivos de lentes ficam juntos; use o arquivo principal.
2. Abra o painel Stats (Dashboard) e importe o `.fit` do clipe.
3. Não use correção de horário no Studio: o arquivo já sai ajustado. Se o Studio recusar o `.fit`, tente o `.gpx`.

## 3. Conferir os dados

Para cada clipe, confira em três pontos do vídeo:

| Ponto | O que conferir |
|---|---|
| Começo (primeiros 10 s) | Os indicadores aparecem? Velocidade e frequência cardíaca fazem sentido para o que se vê? |
| Meio (o acontecimento escolhido) | A parada, a subida ou o sprint aparece nos dados no mesmo instante do vídeo? |
| Fim (últimos 10 s) | Os dados continuam até o fim, ou somem antes? |

Se o PaceTake avisou que o clipe é parcial, o trecho sem dados deve ficar sem indicadores, sem valores inventados.

## 4. Registrar o resultado

1. Em **Baixar e usar**, responda "Funcionou no …?" em cada clipe testado. A resposta fica no navegador e aparece
   no manifesto do ZIP. Para que ela conte nas estatísticas do site, toque em **Enviar retorno anônimo**: sai só
   o destino, o resultado, o motivo, o número da versão do editor e o tipo de sistema, nada de arquivos, nomes,
   rotas ou horários. Se preferir, **Copiar resumo do retorno** copia o mesmo texto para colar onde quiser.
2. Anote os campos da tabela de [como registrar um teste](HOMOLOGACAO.md#como-registrar-um-teste).
3. Guarde capturas do editor nos três pontos. Para o registro público, recorte mapa, rota, nomes e qualquer
   localização. Os arquivos originais (FIT e vídeos) não precisam ser enviados.

Um destino só passa a "Homologado" com importação aceita e indicadores conferidos no começo, no meio e no fim.
