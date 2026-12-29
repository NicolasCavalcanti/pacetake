# Métricas do PaceTake

Como o PaceTake mede o uso sem coletar dados pessoais nem dados das atividades, o que cada evento quer dizer e
como chegar aos números que importam: visitantes, sincronizações iniciadas e concluídas, destinos usados e taxas
de sucesso. A configuração (ID do Umami, retenção, modo) está em [CONFIGURACAO.md](CONFIGURACAO.md).

## Como a medição funciona

- **Umami**, sem cookies e sem guardar o IP; a localização fica no nível de país, região e cidade. O envio vai
  direto para a API do Umami, sem script de terceiros na página.
- **Só no domínio oficial** (`getpacetake.com` e `www`). O arquivo baixado, o artefato no Claude e os testes locais
  nunca enviam nada.
- **Conta por padrão, com opção de desligar** (decisão de 04/12/2026): "Desativar" no rodapé da ferramenta e
  "Desligar" na página de privacidade. A escolha fica no navegador. Com o Global Privacy Control ligado, nada é
  contado. O modo "só com permissão" existe (`VITE_ANALYTICS_CONSENT=optin`), mas não é o usado.
- **Só sai o que está na lista abaixo**, com valores fechados. O filtro fica em `src/analytics/index.ts`
  (`EVENTS`) e descarta qualquer outra coisa. Nunca saem arquivos, nomes de arquivo, rotas, coordenadas,
  horários, datas, hashes da atividade ou texto digitado (da versão do editor sai só o número, e do sistema, só
  a família).
- **Os números são um piso**: quem desligou as estatísticas, usa GPC ou tem um bloqueador que barra o Umami não
  aparece. Compare períodos e proporções, não totais absolutos.

O site também pode usar o **Google Analytics**, só nas páginas públicas e com cookies só com permissão; veja
[CONFIGURACAO.md](CONFIGURACAO.md). Esta página trata do Umami.

## Visitas

Cada página do site conta uma visualização com o próprio caminho (por exemplo `/en/guides/dji-mimo-watch-data/`),
e a ferramenta conta como `/app/`. A origem só aparece quando o visitante veio de outro site, e só o domínio
(sem o caminho da página de origem). Nenhum endereço leva parâmetros.

- **Visitantes**: o número de visitantes do painel do Umami (site e ferramenta juntos).
- **Visitantes da ferramenta**: visitantes da página `/app/`.
- **Guias mais lidos**: páginas que começam com `/guias/`, `/en/guides/` e `/es/guias/`.

## Eventos

Todo evento leva também `v` (versão do app, por exemplo `0.5.0`) e `lang` (`pt`, `en` ou `es`).

| Evento | Quando acontece | Propriedades |
|---|---|---|
| `flow_start` | Primeiro arquivo (FIT ou vídeo) ou clipe cadastrado à mão num projeto. Uma vez por projeto. | — |
| `analysis_done` | Atividade lida e metadados de todos os clipes lidos. Uma vez por projeto. | `clips`: `1`, `2-3`, `4-10` |
| `clip_diagnosed` | Uma vez por clipe, com a situação em que ele chega na conferência. | `status` (abaixo), `camera`: `dji`, `insta360`, `other`, `manual`; `start`: `camera` (lido do arquivo) ou `typed` (informado pela pessoa) |
| `export_done` | Geração terminada (não conta se a pessoa cancelar). Gerar de novo conta de novo. | `dest`, `files`: `0`, `1`, `2-3`, `4-10` (arquivos gerados); `failed`: `yes`/`no` (algum clipe falhou); `partial`: `yes`/`no` (algum clipe com dados só em parte do vídeo) |
| `download` | Cada arquivo baixado. | `dest`; `kind`: `fit`, `gpx`, `zip`, `report` |
| `editor_feedback` | Só quando a pessoa toca em **Enviar retorno anônimo** depois de responder "Funcionou no …?". | `dest`; `answer`: `worked`/`failed`; `reason`: `time` (dados fora do tempo), `rejected` (arquivo não aceito), `indicators` (indicadores faltando), `not-found` (não achou o arquivo no celular), `other`, `none`; `os`: `android`, `ios`, `windows`, `macos`, `linux`, `other`, `unknown`; `editor_version`: só o número (ex.: `1.80.2`); `device`: `mobile`/`desktop`; `tracked`: `yes`/`no` (se a pessoa está com as estatísticas ligadas) |

`dest` é sempre `mimo` (DJI Mimo), `insta360-app` (Insta360 App) ou `insta360-studio` (Insta360 Studio).

Situações de `clip_diagnosed.status`: `pronto` (tudo certo), `aguardando-horario` (falta data, hora ou fuso),
`aguardando-duracao`, `precisa-revisao` (horário a conferir: metadados e nome divergem, ou cópia da galeria sem
o nome original da câmera),
`sem-correspondencia` (o vídeo não cai dentro da atividade), `cobertura-parcial`, `filmagem-a-confirmar`
(sinais de vídeo editado, câmera lenta ou timelapse), `aguardando-atividade`, `editando`, `gerado` e
`erro-exportacao`.

O retorno do editor é um pedido explícito da pessoa: ele é enviado mesmo com as estatísticas desligadas, e o
`tracked: no` marca esses casos.

## Os números que importam

Use **visitantes únicos** (o funil e as metas do Umami contam assim) para as taxas, e não o total de eventos:
gerar de novo e baixar vários arquivos repetem eventos na mesma visita.

| Número | Como calcular no Umami |
|---|---|
| Sincronizações iniciadas | Visitantes com `flow_start`. |
| Sincronizações concluídas | Visitantes com `export_done` e `files` diferente de `0`. |
| **Taxa de preparo** (o PaceTake levou do arquivo ao FIT) | Concluídas ÷ iniciadas. No funil: `flow_start` → `export_done`. |
| Destinos usados | `export_done` por `dest`. |
| Taxa de download | Visitantes com `download` ÷ visitantes com `export_done`. |
| Clipes com falha na geração | `export_done` com `failed = yes` ÷ total de `export_done`. Deve ficar perto de zero. |
| Onde as pessoas travam | `clip_diagnosed` por `status`. Muito `aguardando-horario` ou `sem-correspondencia` pede ajuda melhor no início do vídeo. |
| Horário digitado | `clip_diagnosed` com `start = typed` ÷ total. Mostra quantos vídeos chegam sem o horário da câmera (cópias da galeria). |
| **Sucesso informado no editor**, por destino | `editor_feedback` com `answer = worked` ÷ (`worked` + `failed`), separado por `dest`. |
| Motivos de falha no editor | `editor_feedback` com `answer = failed`, por `reason`, `dest` e `editor_version`. |
| Taxa de resposta do retorno | `editor_feedback` com `tracked = yes` ÷ visitantes com `export_done`. |

O **sucesso informado** é o mais próximo de "funcionou de verdade", mas vem só de quem respondeu e tocou em
Enviar: é uma amostra que se escolheu sozinha. Ele não substitui a homologação com teste real
([HOMOLOGACAO.md](HOMOLOGACAO.md)), e um destino continua "Em teste" até lá.

## Onde ver no Umami

- **Painel do site**: visitantes, visualizações, páginas, origens, países, navegadores e sistemas.
- **Eventos**: total de cada evento no período.
- **Relatórios > Insights**, com o campo **Event Properties**: a contagem por valor de cada propriedade, por
  exemplo `dest` do `export_done` ou `reason` do `editor_feedback`.
- **Relatórios > Funnel**: crie o funil "Sincronização" com os passos (todos do tipo evento) `flow_start`,
  `analysis_done`, `export_done` e `download`, com janela de 60 minutos. Ele mostra a taxa de preparo e onde as
  pessoas desistem.

## Mudou algum evento?

1. Altere `EVENTS` em `src/analytics/index.ts` e esta página na mesma alteração.
2. Rode `npx vitest run src/analytics` e `node scripts/e2e-site.mjs`: o teste de ponta a ponta confere, num site
   de teste com as contas ligadas, que só saem os eventos previstos e nenhum dado do projeto.
3. Se o evento carregar algo novo sobre a pessoa ou o projeto, atualize também a página de privacidade
   (`src/site/content.ts`, `PRIVACY_PAGE`).
