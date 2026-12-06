# Homologação nos editores

Registro dos testes reais de importação dos arquivos do PaceTake no **DJI Mimo**, no **Insta360 App** e no
**Insta360 Studio** (RF-08 e RF-17 da especificação de evolução).

A validação interna do app (estrutura FIT, CRC, janela do clipe e resumo) prova que o arquivo está bem formado.
Ela **não** prova que o editor importa o arquivo e mostra os dados no tempo certo. Isso só um teste real mostra.

## Situação atual

<!-- A tabela abaixo precisa bater com src/core/compat.ts. O teste src/ui/__tests__/phase-b.test.ts confere. -->

| Destino | Situação | Atualizado em | Resumo |
|---|---|---|---|
| DJI Mimo | Em teste | 2026-12-06 | Android com DJI Osmo Nano. Nos dois testes o Mimo recusou o arquivo num vídeo já exportado pelo Mimo; a ajuda da DJI confirma que a exportação muda a hora do vídeo. Falta testar com o clipe aberto pelo álbum da câmera. |
| Insta360 App | Em teste | 2026-12-04 | Android com Insta360 X5 (INSV 360°). O app passou a ler o arquivo depois da correção do cabeçalho (0.2.0). A correspondência com o vídeo espera novo teste com o início corrigido (0.2.1). |
| Insta360 Studio | Não testado | 2026-12-04 | Ainda sem importação real registrada. |

Situações possíveis:

- **Homologado:** pelo menos um teste real com importação aceita, indicadores conferidos no começo, no meio e
  no fim do vídeo, versão do editor anotada e evidência guardada.
- **Em teste:** já houve teste real, mas ainda falta cumprir a regra acima.
- **Não testado:** nenhum teste real registrado. O app avisa isso na escolha do destino e no resultado.
- **Não suportado:** o teste real mostrou que a combinação não funciona. A limitação aparece no app.

## Testes registrados

| Data | Destino | PaceTake | Editor e versão | Aparelho e sistema | Câmera | Gravação | Origem do FIT | Fuso | Importação | Início / meio / fim | Resultado | Evidência |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-03 | Insta360 App | 0.1 | não anotada | Android | Insta360 X5 | INSV 360° | não anotada | não anotado | Recusada | não conferidos | Arquivo recusado. Causa provável: byte de protocolo fora do padrão no cabeçalho do FIT, corrigido na 0.2.0. | relato no projeto |
| 2026-12-04 | Insta360 App | 0.2.0 | não anotada | Android | Insta360 X5 | INSV 360° | não anotada | não anotado | Aceita | não conferidos | O app avisou que os dados não correspondem ao vídeo: o início do clipe estava sem os segundos, porque o app mostra só hora e minuto. Corrigido na 0.2.1; falta repetir. | captura cedida, recortada |
| 2026-12-06 | DJI Mimo | 0.5.0 | não anotada | Android | DJI Osmo Nano | MP4 exportado pelo editor do Mimo | não anotada | não anotado | Recusada | não conferidos | Mensagem: "Tempo do arquivo de dados esportivos incompatível com o tempo de gravação de vídeo". O vídeo era uma exportação do editor do Mimo, feita quase duas horas depois da gravação; o FIT cobria o horário da gravação. Causa provável: o Mimo compara os dados com a hora da exportação. Falta repetir com o clipe original. | capturas cedidas |
| 2026-12-06 | DJI Mimo | não anotada | não anotada | Android | DJI Osmo Nano | MP4 exportado pelo Mimo | não anotada | não anotado | Recusada | não conferidos | Segunda tentativa, de novo com o vídeo exportado. Mesma mensagem. A ajuda da DJI sobre importar FIT confirma que um vídeo já exportado pelo Mimo muda de hora e não casa com os dados; a importação deve ser feita no clipe aberto pelo álbum da câmera. | capturas cedidas |

## Como registrar um teste

Siga o [roteiro de teste](ROTEIRO_DE_TESTE.md) e anote, para cada arquivo testado:

| Campo | Exemplo |
|---|---|
| Data do teste | 2026-12-05 |
| Versão do PaceTake | 0.4.0 (aparece no rodapé do app e no relatório) |
| Destino e versão do editor | Insta360 App 1.xx (em Configurações > Sobre) |
| Aparelho e sistema | Android 15 |
| Câmera | Insta360 X5 |
| Tipo de gravação | INSV 360°, MP4 plano, DJI MP4… |
| Origem do FIT | relógio ou app que gerou a atividade |
| Fuso da gravação | America/Sao_Paulo |
| Importação | aceita, recusada, aceita com aviso |
| Indicadores no começo, no meio e no fim | sim / sim / não, com o que apareceu |
| Falhas | mensagem do editor, dado fora do lugar, campo ausente |
| Evidência | capturas recortadas, sem mapa, rota, nome ou localização |
| Resultado | funcionou, não funcionou, funcionou em parte |

## Como atualizar a situação

1. Acrescente o teste na lista `tests` do destino em `src/core/compat.ts`. Os textos ficam em português e
   ganham tradução em `src/i18n/entries.ts`.
2. Mude `status` só quando a regra da situação for cumprida. O teste `statusIsJustified` falha se um destino for
   marcado como homologado sem um teste real que cumpra a regra.
3. Atualize as duas tabelas deste arquivo e rode `npm test`.

O app, o resultado de cada clipe e a futura página pública de compatibilidade leem a situação de
`src/core/compat.ts`. Nenhum destino é anunciado como compatível sem passar por aqui.
