# Changelog

As versões seguem o rodapé do app (`APP_VERSION` em `src/core/destinations.ts`). O perfil de saída
(`PROFILE_VERSION`) muda quando o conteúdo do FIT gerado muda.

## 0.4.0 — 2026-12-04

Qualidade e experiência (prioridades P0 e P1 da especificação de evolução). Perfil de saída `pt-derivado-1.3.0`.

**Integridade do horário e dos dados (RF-01 a RF-04)**
- A cobertura de cada clipe conta só registros com medições: registros vazios no começo do FIT não contam mais
  como dados, e intervalos sem amostras e indicadores que faltam em trechos aparecem por clipe. O FIT gerado leva
  só registros com medições.
- O início do vídeo mostra de onde veio (nome original ou metadado); quando as duas origens não batem, as duas
  aparecem para escolher, e dá para voltar ao valor lido do arquivo.
- Horário de verão: horário inexistente ou repetido no fuso escolhido pede decisão explícita. Acontecimentos
  depois da meia-noite caem no dia certo.
- A linha do tempo mostra cada clipe na janela que de fato será usada, com o ajuste próprio quando houver.

**Robustez e homologação (RF-05 a RF-08)**
- Sinais de vídeo editado, reexportado, em câmera lenta ou timelapse são avaliados por clipe; só o clipe com sinal
  pede confirmação, e um vídeo novo nunca herda a resposta de outro.
- "FIT validado" (estrutura conferida) fica separado de "funcionou no editor", que só a pessoa informa, por destino
  e por versão do arquivo. A falha inesperada de um clipe fica só nele.
- Gráficos com redução de amostras por faixa, sem travar em atividades longas.
- Matriz de compatibilidade por destino no app e em `docs/HOMOLOGACAO.md`, com roteiro de teste. O GitHub roda
  tipos, testes de unidade e testes ponta a ponta em toda alteração e só publica depois que tudo passa.
- Pendente: importação real nos três editores (DJI Mimo, Insta360 App e Insta360 Studio). Até lá, o app mostra
  cada destino como "Não testado" ou "Em teste", nunca como homologado.

**Jornada, problemas guiados e celular (RF-09 a RF-11)**
- Três etapas: Adicionar arquivos, Conferir sincronização e Baixar e usar. A conferência reúne o início de cada
  vídeo e a sincronização; só o clipe com pendência abre o formulário. Os arquivos são gerados ao abrir a etapa final.
- Cada pendência mostra o clipe, a causa em linguagem simples, se impede seguir e o botão que resolve.
- No celular: etapa atual por nome e progresso, alvos de toque de 44 px, foco no título ao trocar de etapa, lista
  de clipes com semântica de lista e anúncio do resultado da geração. Testado a 320 e 390 px nos três idiomas.

## 0.3.0 — 2026-12-04
- Site em português, inglês e espanhol, com detecção pelo navegador e escolha salva.

## 0.2.2 — 2026-12-04
- Ajuda do Insta360 com a captura real da tela Informações do arquivo.

## 0.2.1 — 2026-12-04
- Início com segundos pelo nome original da câmera (o app Insta360 mostra só hora e minuto).

## 0.2.0 — 2026-12-03
- Insta360: cabeçalho do FIT no padrão (protocolo 1.0) e GPX alternativo para o Insta360 App e o Studio.

## 0.1.0 — 2026-12-03
- Primeira versão: FIT derivado por gravação para DJI Mimo, Insta360 App e Insta360 Studio, tudo no navegador.
