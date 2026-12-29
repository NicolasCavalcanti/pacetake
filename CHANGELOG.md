# Changelog

As versões seguem o rodapé do app (`APP_VERSION` em `src/core/destinations.ts`). O perfil de saída
(`PROFILE_VERSION`) muda quando o conteúdo do FIT gerado muda.

## Site — 2026-12-29

- Google Analytics nas páginas públicas, pelo contêiner `GTM-5GNCB2SG` (`VITE_GTM_ID` e `VITE_GA_ID`), nunca na
  ferramenta. A tag fica no HTML com os cookies bloqueados até a pessoa permitir; os de publicidade continuam
  negados. Recusar, ou o Global Privacy Control, desliga os envios e apaga os cookies. A política de privacidade
  descreve o que o Google recebe em cada caso.

## Site — 2026-12-09

Preparação do site para a revisão do Google AdSense. A ferramenta (`/app/`) e o FIT gerado não mudaram.

- Seis guias novos nos três idiomas: exportar o FIT do Garmin Connect; exportar do Strava, COROS, Polar, Suunto e
  Apple Watch; FIT, GPX ou TCX; como gravar para ter dados no vídeo; fuso horário e horário de verão; vários
  clipes de uma atividade. Os guias ganham tabela simples, autoria e seção no índice.
- Índice de guias (`/guias/`, `/en/guides/`, `/es/guias/`) por etapa, ligado no menu e na trilha de navegação.
- Páginas Sobre, Contato e Termos de uso, ligadas no rodapé de todas as páginas, com aviso de marcas de terceiros.
  Sem e-mail configurado, o contato aponta para as issues do GitHub.
- Política de privacidade: com o ID do editor do AdSense, traz o texto exigido pelo Google (cookies de
  fornecedores terceiros, Configurações de anúncios, fornecedores e uso de dados de sites parceiros), além de
  cookies e armazenamento, links externos, direitos (LGPD e GDPR), mudanças e contato.

## 0.5.2 — 2026-12-06

Segundo teste no DJI Mimo, de novo com um vídeo já exportado pelo Mimo, e a mesma recusa. O FIT gerado não mudou
(perfil `pt-derivado-1.3.0`).

- A ajuda da DJI sobre importar FIT confirma a causa: um vídeo já exportado pelo Mimo muda de hora e não casa com
  os dados. A importação deve ser feita na filmagem original, aberta pelo álbum da câmera, com a câmera conectada.
- Os passos do Mimo seguem esse caminho: conectar a câmera, abrir o clipe pelo álbum da câmera, Dashboard >
  Importação de dados > Importar c/ dados esportivos, e só depois exportar.
- O aviso para vídeo com nome de exportação do Mimo, a observação sobre a mensagem de tempo incompatível, a página
  de compatibilidade e o guia de dados fora de sincronia dizem o mesmo.

## 0.5.1 — 2026-12-06

Primeiro teste real no DJI Mimo (Android, DJI Osmo Nano). O FIT gerado não mudou (perfil `pt-derivado-1.3.0`).

- O Mimo recusou o arquivo com "Tempo do arquivo de dados esportivos incompatível com o tempo de gravação de
  vídeo". O vídeo aberto era uma exportação do editor do próprio Mimo, e nela o Mimo usa a hora da exportação,
  não a da gravação; o FIT cobria a gravação. Causa provável, a confirmar com o clipe original.
- Os passos do Mimo pedem o clipe original e mandam conferir em File Info se a hora é a do início da gravação.
  As observações do Mimo explicam essa mensagem e o que fazer: aplicar o painel no clipe original e só depois
  exportar.
- Um vídeo com nome de exportação do Mimo (`dji_export_…`) pede confirmação, com o motivo.
- A página de compatibilidade traz a mensagem do Mimo entre os problemas conhecidos, e o DJI Mimo passa a
  "Em teste", com o teste registrado.

## 0.5.0 — 2026-12-04

Site público, medição com privacidade e estrutura de apoio e anúncios (fase D, RF-12 a RF-17). Perfil de saída
`pt-derivado-1.3.0`: o FIT gerado não mudou.

**Site em getpacetake.com (RF-12, RF-17)**
- Página inicial, cinco guias (DJI Mimo, Insta360 App, Insta360 Studio, horário original do vídeo e dados fora de
  sincronia), compatibilidade e privacidade, em português, inglês e espanhol, com troca de idioma que leva à mesma
  página no outro idioma.
- A ferramenta passou para `/app/` e abre no idioma da página de onde a pessoa veio. O rodapé dela leva aos guias,
  à compatibilidade e à privacidade.
- Para buscadores: título e descrição por página, canonical, hreflang, Open Graph com imagem, sitemap, robots e
  página de erro 404.
- Compatibilidade pública: a situação de cada destino, o que não é suportado e os problemas conhecidos com a
  alternativa.

**Estatísticas anônimas (RF-13, RF-14)**
- Visitas, sincronizações iniciadas e concluídas, destinos, downloads e a situação de cada clipe, sem cookies e
  sem dados das atividades: nada de arquivos, nomes, rotas, coordenadas ou horários. Contam por padrão, com
  "Desativar" no rodapé da ferramenta e "Desligar" na página de privacidade, e respeitam o Global Privacy
  Control. Só o domínio oficial envia.
- Retorno do editor: "Enviar retorno anônimo" depois de responder "Funcionou no …?", com o número da versão do
  editor e o tipo de sistema, nunca o texto digitado. "Copiar resumo do retorno" continua disponível.
- Passam a funcionar quando o ID do site no Umami for configurado. Eventos e cálculos em `docs/METRICAS.md`.

**Apoio e anúncios (RF-15, RF-16)**
- Apoio voluntário (Buy Me a Coffee): link no rodapé, página de apoio e um convite discreto depois de
  "funcionou". Aparece quando o link for configurado, e nada é bloqueado.
- AdSense preparado e desligado. Só com o ID do editor, o site ganha a meta tag de verificação e o `ads.txt`, sem
  anúncios. Com o bloco de anúncio configurado, um espaço identificado só nos guias, que carrega depois de a
  pessoa permitir; nunca na ferramenta.

**Outros**
- A resposta escolhida em "Funcionou no …?" aparece marcada.
- O GitHub testa também o site completo (páginas, idiomas, 404, estatísticas e anúncios) antes de publicar.
- Configuração pública do site em `.env.production`, com o passo a passo em `docs/CONFIGURACAO.md`.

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
