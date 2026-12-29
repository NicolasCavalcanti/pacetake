# Configuração do site

O que dá para ligar e desligar no PaceTake publicado, onde fica e o passo a passo de cada conta. Tudo o que
depende de conta (estatísticas, apoio, anúncios) fica desligado enquanto o campo estiver vazio, e o app funciona
igual com ou sem essas contas.

## Onde fica

- **`.env.production`**: a configuração do site oficial, versionada no repositório. É lida por `npm run build` e
  pela publicação no GitHub Actions. Só valores públicos: tudo o que está ali aparece nas páginas publicadas.
  Nunca coloque senha ou chave secreta nesse arquivo.
- **`.env.example`**: lista todas as variáveis, com os valores padrão.
- **`.env.local`** (fora do git): para testar outra combinação no seu computador.

Para mudar o site publicado, edite `.env.production` no `main` (dá para fazer pelo próprio GitHub, no botão de
editar o arquivo). O GitHub Actions roda todos os testes e publica em seguida, em alguns minutos.

| Variável | Para que serve | Hoje |
|---|---|---|
| `VITE_SITE_URL` | Endereço oficial: links canônicos, sitemap, e o único domínio que envia estatísticas. | `https://getpacetake.com` |
| `VITE_ANALYTICS_SITE_ID` | ID do site no Umami. Vazio: nada é enviado. | vazio |
| `VITE_GTM_ID` | Contêiner do Google (`GTM-…`) com o Google Analytics, nas páginas públicas, com cookies só com permissão. Vazio: nada. | `GTM-5GNCB2SG` |
| `VITE_GA_ID` | Propriedade do Google Analytics (`G-…`) que está dentro do contêiner. Troque junto com ele. | `G-4MNWVEB1HV` |
| `VITE_SUPPORT_URL` | Link de apoio (Buy Me a Coffee). Vazio: o apoio não aparece. | vazio |
| `VITE_ADSENSE_CLIENT` | ID do editor no AdSense (`ca-pub-…`): verificação do site, sem anúncios. | `ca-pub-9817281883981475` |
| `VITE_ADSENSE_SLOT` | ID do bloco de anúncio: liga o espaço de anúncio nos guias. | vazio |
| `VITE_CONTACT` | Contato público (e-mail ou página), na página Contato e na privacidade. Vazio: só as issues do GitHub. | `pacetake2026@gmail.com` |
| `VITE_OWNER_NAME` | Nome de quem mantém o site, em Sobre e como autor dos guias. Vazio: "desenvolvedor independente". | vazio |
| `VITE_REPO_URL` | Repositório público (issues como canal de contato, links em Sobre e Termos). | padrão |
| `VITE_ANALYTICS_HOST` | Servidor do Umami, se não for o Umami Cloud. | padrão |
| `VITE_ANALYTICS_CONSENT` | `optout` (padrão): conta por padrão, com opção de desligar. `optin`: só com permissão. | padrão |
| `VITE_ANALYTICS_RETENTION_MONTHS` | Retenção informada na política de privacidade. | padrão (6) |

## Domínio e HTTPS

O site está em `getpacetake.com`, configurado em **Settings > Pages > Custom domain** do repositório. Como a
publicação é feita pelo GitHub Actions, não precisa de arquivo `CNAME` no repositório. O endereço antigo
(`nicolascavalcanti.github.io/pacetake/`) e o `www` redirecionam para o domínio.

O certificado do domínio já foi emitido (`https://getpacetake.com` funciona desde 04/12/2026). Deixe marcado
**Enforce HTTPS** na mesma tela, para o endereço em http redirecionar para https. Se o certificado precisar ser
emitido de novo e a opção ficar indisponível por muito tempo, o GitHub sugere remover o domínio, digitá-lo de novo
e salvar, e conferir se o DNS não tem registros sobrando (`A`, `AAAA` ou `CNAME` além dos do GitHub Pages).

Todos os links internos do site são relativos, e a página de erro (404) parte da raiz do domínio sem o
endereço completo, então o site funciona em http e em https.

## Estatísticas (Umami)

1. Crie a conta em [umami.is](https://umami.is) (o plano Hobby, gratuito, guarda os dados por 6 meses).
2. Adicione o site: nome `PaceTake`, domínio `getpacetake.com`.
3. Copie o **Website ID**: ele aparece ao editar o site, em Settings > Websites, e também no código de
   rastreamento, como `data-website-id="…"`. É um código no formato `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`.
4. Coloque em `VITE_ANALYTICS_SITE_ID` no `.env.production`. O código de rastreamento do Umami não precisa ser
   colado no site: o PaceTake envia direto para a API do Umami, só com os eventos previstos.
5. Depois da publicação, abra `getpacetake.com` e confira a visita em **Realtime** no Umami.

Se mudar de plano, ajuste `VITE_ANALYTICS_RETENTION_MONTHS` (Pro: 24 meses; Business: 60), porque a política de
privacidade informa esse prazo. O que é medido e como ler os números está em [METRICAS.md](METRICAS.md).

## Google Analytics

O contêiner do Google está em `VITE_GTM_ID`, e a propriedade dentro dele, em `VITE_GA_ID`. **Troque os dois juntos**: com
o ID da propriedade errado, a recusa deixa de desligar os envios. A tag fica no HTML de todas as páginas públicas
(decisão de 29/12/2026, para o teste de instalação do Google encontrá-la), com o Consent Mode:

- **sem resposta**: o script carrega com todos os cookies negados e o Google recebe a visita sem cookies;
- **Permitir**: entram os cookies de estatística (`_ga`); os de publicidade continuam negados;
- **recusar**, Global Privacy Control ou outro domínio: o script é baixado, mas nada da visita é enviado;
- **nunca na ferramenta** (`/app/`): a medição automática do Google Analytics registra nomes de arquivos baixados, e
  o PaceTake promete que eles não saem do aparelho.

Para conferir depois da publicação: abra `getpacetake.com`, toque em **Permitir** e veja a visita em
**Relatórios > Tempo real** no Google Analytics. As visitas sem cookies não aparecem uma a uma nos relatórios.

A tag da propriedade (`G-…`) já vem dentro do contêiner: não cole outra tag no site. A política de
privacidade informa retenção de até 14 meses, o máximo do Google Analytics gratuito. Se ligar no contêiner outras
tags (anúncios, remarketing, mapas de calor), atualize antes a política (`PRIVACY_PAGE`).

## Apoio (Buy Me a Coffee)

1. Crie a página em [buymeacoffee.com](https://buymeacoffee.com).
2. Copie o endereço público, no formato `https://buymeacoffee.com/seu-usuario`, e coloque em `VITE_SUPPORT_URL`.

Com o link configurado, aparecem: o link "Apoie o PaceTake" no rodapé do site e da ferramenta, a página
`/support/` nos três idiomas e um convite discreto depois que a pessoa diz que o arquivo funcionou no editor.
Nada é bloqueado nem interrompido: o PaceTake continua gratuito e completo.

## Anúncios (Google AdSense)

**Agora, para verificar a conta:** coloque só `VITE_ADSENSE_CLIENT` com o ID do editor (`ca-pub-` seguido de
16 números; aparece nas informações da conta, nas configurações do AdSense). O site passa a ter a meta tag
`google-adsense-account` em todas as páginas e o arquivo `getpacetake.com/ads.txt`. Nenhum anúncio aparece e
nenhum script do Google é carregado. No AdSense, em **Sites**, adicione `getpacetake.com`, escolha a verificação
por **meta tag** (ou por ads.txt), confirme e peça a revisão. Não use a opção do código do AdSense (o script
`adsbygoogle.js`): o site não o coloca no cabeçalho, porque ele carregaria o Google em todas as páginas, sem
permissão, e poderia ligar anúncios automáticos fora dos guias.

**O que o site já tem para a revisão:** páginas Sobre (`/about/`), Contato (`/contact/`), Termos de uso
(`/terms/`) e índice de guias (`/guias/`), links para elas no rodapé de todas as páginas, aviso de marcas de
terceiros, autoria nos guias e, na política de privacidade, o texto que o AdSense exige (cookies de fornecedores
terceiros, incluindo o Google; Configurações de anúncios; lista de fornecedores e link para "como o Google usa
dados de sites parceiros"). Esse texto aparece assim que `VITE_ADSENSE_CLIENT` está preenchido, antes mesmo de
ligar o bloco de anúncio. Antes de pedir a revisão, preencha `VITE_CONTACT` com um e-mail e, de preferência,
`VITE_OWNER_NAME`, cadastre o site no Google Search Console e envie o `sitemap.xml`.

**Depois da aprovação, para ligar:** crie um bloco de anúncio de display no AdSense e coloque o número do bloco
(`data-ad-slot`) em `VITE_ADSENSE_SLOT`. Os anúncios ficam:

- só nos guias, depois do conteúdo e do convite para a ferramenta, com o rótulo "Publicidade" e espaço reservado;
- desligados até a pessoa tocar em "Mostrar anúncios" (a escolha fica no navegador e pode ser mudada na página de
  privacidade), porque os anúncios do Google usam cookies;
- nunca na ferramenta (`/app/`), na página inicial, na compatibilidade ou na privacidade.

Antes de ligar para visitantes da Europa (EEE, Reino Unido e Suíça), veja a exigência do Google de uma plataforma
de consentimento certificada para anúncios personalizados nessas regiões. O próprio AdSense oferece uma, em
**Privacidade e mensagens**. Sem ela, esses visitantes recebem no máximo anúncios não personalizados ou limitados.

## Conferir

`npm run build` gera o site em `dist/` (ferramenta em `dist/app/`) e `npm run preview:site` o serve localmente.
`node scripts/e2e-site.mjs` testa o site gerado e, num build de teste com todas as contas ligadas, confere que só
saem os eventos previstos, que desligar funciona e que os anúncios só carregam depois de permitidos.
