// Páginas do site público, renderizadas em HTML estático no build (RF-12): conteúdo indexável, sem depender
// de JavaScript. O script do site (client.js) só cuida de tema, estatísticas e anúncios opcionais.
import type { ReactNode } from 'react';
import { APP_PATH, sitePath, type SitePageId } from '../config';
import { COMPAT, COMPAT_LABEL, type CompatStatus } from '../core/compat';
import { DESTINATIONS, destinationById } from '../core/destinations';
import type { DestinationId } from '../core/types';
import { t, type Lang } from '../i18n';
import { AppIcon } from '../ui/common';
import { Insta360InfoShot } from '../ui/TimeHelp';
import { COMPAT_PAGE, HOME, NOT_FOUND, PRIVACY_PAGE, SUPPORT_PAGE, UI, platformName } from './content';
import { ABOUT_PAGE, CONTACT_PAGE, GUIDE_GROUP_ORDER, GUIDES_PAGE, TERMS_PAGE } from './content-pages';
import { GUIDE_DIR, GUIDES, guideById } from './guides';
import { HTML_LANG, OG_LOCALE, SITE_LANGS, type Block, type GuideDef, type GuideId, type PageDef, type SiteConfig, type Tri } from './types';

export interface Assets { css: string; js: string; og: string; icon: string }

/** Tudo o que uma página precisa saber para montar links e textos. */
export interface Ctx { lang: Lang; cfg: SiteConfig; page: PageDef; assets: Assets }

export const guidePath = (id: GuideId, lang: Lang) => `${GUIDE_DIR[lang]}${guideById(id).slug[lang]}/`;
/** Caminho relativo de uma página para outro caminho do site (funciona na raiz do domínio ou numa subpasta). */
export function relPath(from: string, to: string): string {
  const depth = from.split('/').filter(Boolean).length;
  return '../'.repeat(depth) + to || './';
}
const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

function helpers(c: Ctx) {
  const self = c.page.paths[c.lang];
  const rel = (to: string) => relPath(self, to);
  const L = (x: Tri, vars?: Record<string, string | number>) => (vars ? fill(x[c.lang], vars) : x[c.lang]);
  const abs = (path: string) => `${c.cfg.siteUrl}/${path}`;
  const appHref = () => `${rel(APP_PATH)}?lang=${c.lang}`;
  const pageHref = (id: SitePageId) => rel(sitePath(c.lang, id));
  const href = (target: string): string => {
    if (target === 'app') return appHref();
    if (target.startsWith('guide:')) return rel(guidePath(target.slice(6) as GuideId, c.lang));
    if (target.startsWith('page:')) return pageHref(target.slice(5) as SitePageId);
    return target;
  };
  const date = (iso: string) => new Intl.DateTimeFormat(HTML_LANG[c.lang], { day: 'numeric', month: c.lang === 'en' ? 'short' : '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
  return { self, rel, L, abs, appHref, pageHref, href, date };
}

// --- Texto com **negrito**, `código` e [links](destino) ------------------------------------------------
export function Md({ text, href }: { text: string; href: (t: string) => string }) {
  return <>{inline(text, href)}</>;
}
function inline(s: string, href: (t: string) => string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[1] !== undefined) out.push(<strong key={i++}>{inline(m[1], href)}</strong>);
    else if (m[2] !== undefined) out.push(<code key={i++}>{m[2]}</code>);
    else out.push(<a key={i++} href={href(m[4])}>{inline(m[3], href)}</a>);
    last = re.lastIndex;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

// --- Moldura ------------------------------------------------------------------------------------------
interface Meta { title: string; description: string; noindex?: boolean; jsonLd?: object; ogType?: 'website' | 'article' }

const THEME = "try{var t=localStorage.getItem('pt-theme');var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-theme',d?'dark':'light')}catch(e){}";
const json = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c');

/** Anúncios ligados: ID do editor e do bloco. Só o ID do editor serve para verificar o site no AdSense. */
export const adsOn = (cfg: SiteConfig) => Boolean(cfg.ads.client && cfg.ads.slot);

/**
 * Tag do Google, em HTML. A primeira parte precisa vir antes do gtm.js, e o React moveria um script async para o
 * começo do <head>; por isso o build a insere no HTML pronto. Cookies negados até a pessoa permitir, e nenhum envio
 * (ga-disable) de quem recusou, com Global Privacy Control ou fora do domínio oficial. O client.js cuida das mudanças.
 */
export const googleTag = (cfg: SiteConfig) => {
  if (!cfg.google) return '';
  const host = new URL(cfg.siteUrl).hostname;
  return `<script>window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
(function(){var v=null;try{v=localStorage.getItem('pacetake.google')}catch(e){}
var off=v==='denied'||navigator.globalPrivacyControl===true||['${host}','www.${host}'].indexOf(location.hostname)<0;
if(off)window['ga-disable-${cfg.google.gaId}']=true;
gtag('consent','default',{analytics_storage:v==='granted'&&!off?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});})();
gtag('js', new Date());</script><script async src="https://www.googletagmanager.com/gtm.js?id=${cfg.google.gtmId}"></script>`;
};

/** Configuração que o client.js lê (nada de sensível: são valores públicos do site). */
export function clientConfig(c: Ctx) {
  const { cfg } = c;
  return {
    host: new URL(cfg.siteUrl).hostname,
    path: '/' + c.page.paths[c.lang],
    analytics: cfg.analytics.siteId ? { siteId: cfg.analytics.siteId, endpoint: `${cfg.analytics.host}/api/send`, mode: cfg.analytics.consent } : null,
    ads: adsOn(cfg) ? { client: cfg.ads.client, slot: cfg.ads.slot } : null,
    google: cfg.google ? { gaId: cfg.google.gaId } : null,
    labels: { on: PRIVACY_PAGE.stateOn[c.lang], off: PRIVACY_PAGE.stateOff[c.lang], ask: PRIVACY_PAGE.stateAsk[c.lang], gpc: PRIVACY_PAGE.stateGpc[c.lang] },
  };
}

function Layout({ c, meta, children }: { c: Ctx; meta: Meta; children: ReactNode }) {
  const h = helpers(c);
  const { lang, cfg, page } = c;
  return (
    <html lang={HTML_LANG[lang]}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        {meta.noindex ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={h.abs(h.self)} />}
        {!meta.noindex && SITE_LANGS.map((l) => <link key={l} rel="alternate" hrefLang={HTML_LANG[l]} href={h.abs(page.paths[l])} />)}
        {!meta.noindex && <link rel="alternate" hrefLang="x-default" href={h.abs(page.paths.en)} />}
        <meta name="theme-color" content="#101820" />
        <meta property="og:site_name" content="PaceTake" />
        <meta property="og:type" content={meta.ogType ?? 'website'} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:url" content={h.abs(h.self)} />
        <meta property="og:image" content={h.abs(c.assets.og)} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content={OG_LOCALE[lang]} />
        {SITE_LANGS.filter((l) => l !== lang).map((l) => <meta key={l} property="og:locale:alternate" content={OG_LOCALE[l]} />)}
        <meta name="twitter:card" content="summary_large_image" />
        {cfg.ads.client && <meta name="google-adsense-account" content={cfg.ads.client} />}
        <link rel="icon" type="image/svg+xml" href={h.rel(c.assets.icon)} />
        <link rel="stylesheet" href={h.rel(c.assets.css)} />
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
        <script type="application/json" id="pt-config" dangerouslySetInnerHTML={{ __html: json(clientConfig(c)) }} />
        <script defer src={h.rel(c.assets.js)} />
        {meta.jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json(meta.jsonLd) }} />}
      </head>
      <body>
        <a className="skip" href="#main">{h.L(UI.skip)}</a>
        <header className="site-head">
          <div className="wrap head-row">
            <a className="logo" href={h.pageHref('home')} aria-label={h.L(UI.home)}>
              <AppIcon size={34} /><span className="word">PaceTake</span>
            </a>
            <nav className="head-nav" aria-label={h.L(UI.nav)}>
              <a href={h.pageHref('guides')} aria-current={page.kind === 'guides' ? 'page' : undefined}>{h.L(UI.guides)}</a>
              <a href={h.pageHref('compatibility')} aria-current={page.kind === 'compatibility' ? 'page' : undefined}>{h.L(UI.compatibility)}</a>
            </nav>
            <LangSwitch c={c} />
            <a className="btn primary head-cta" href={h.appHref()}>{h.L(UI.cta)}</a>
          </div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="site-foot">
          <div className="wrap foot-grid">
            <div className="foot-brand">
              <span className="logo small"><AppIcon size={26} /><span className="word">PaceTake</span></span>
              <p>{h.L(UI.footTagline)}</p>
              <p className="muted">PaceTake {cfg.version}</p>
            </div>
            <nav aria-label={h.L(UI.footLinks)} className="foot-nav">
              <a href={h.appHref()}>{h.L(UI.cta)}</a>
              <a href={h.pageHref('guides')}>{h.L(UI.guides)}</a>
              <a href={h.pageHref('compatibility')}>{h.L(UI.compatibility)}</a>
              <a href={h.pageHref('about')}>{h.L(UI.about)}</a>
              <a href={h.pageHref('contact')}>{h.L(UI.contact)}</a>
              <a href={h.pageHref('privacy')}>{h.L(UI.privacy)}</a>
              <a href={h.pageHref('terms')}>{h.L(UI.terms)}</a>
              {cfg.supportUrl && <a href={h.pageHref('support')}>{h.L(UI.support)}</a>}
            </nav>
            <LangSwitch c={c} />
          </div>
          <div className="wrap"><p className="small muted foot-legal">{h.L(UI.trademarks)}</p></div>
        </footer>
        {cfg.google && (
          <section className="ga-ask" aria-labelledby="ga-ask-h" data-ga-ask hidden>
            <div className="wrap ga-row">
              <div>
                <h2 id="ga-ask-h">{h.L(UI.gaAskH)}</h2>
                <p className="small">{h.L(UI.gaAsk)} <a href={`${h.pageHref('privacy')}#google-analytics`}>{h.L(UI.gaMore)}</a></p>
              </div>
              <div className="row"><button type="button" className="btn small" data-ga="granted">{h.L(UI.gaAllow)}</button><button type="button" className="btn small" data-ga="denied">{h.L(UI.adDeny)}</button></div>
            </div>
          </section>
        )}
      </body>
    </html>
  );
}

function LangSwitch({ c }: { c: Ctx }) {
  const h = helpers(c);
  return (
    <nav className="lang-switch" aria-label={h.L(UI.language)}>
      {SITE_LANGS.map((l) => (
        <a key={l} href={h.rel(c.page.paths[l])} hrefLang={HTML_LANG[l]} lang={HTML_LANG[l]} aria-current={l === c.lang ? 'true' : undefined}
          title={{ pt: 'Português', en: 'English', es: 'Español' }[l]}>{l.toUpperCase()}</a>
      ))}
    </nav>
  );
}

const TONE: Record<CompatStatus, string> = { homologado: 'success', 'em-teste': 'warn', 'nao-testado': 'neutral', 'nao-suportado': 'error' };
function StatusPill({ status }: { status: CompatStatus }) {
  return <span className={`pill ${TONE[status]}`}>{t(COMPAT_LABEL[status])}</span>;
}

function Cta({ c, final }: { c: Ctx; final?: boolean }) {
  const h = helpers(c);
  return (
    <div className={`cta-block${final ? ' final' : ''}`}>
      <a className="btn primary big" href={h.appHref()}>{h.L(UI.cta)}</a>
      <p className="small muted">{h.L(UI.ctaNote)}</p>
    </div>
  );
}

// --- Início -------------------------------------------------------------------------------------------
export function HomePage({ c }: { c: Ctx }) {
  const h = helpers(c);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: 'PaceTake', url: h.abs(h.self), applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web', browserRequirements: 'Requires JavaScript', inLanguage: HTML_LANG[c.lang], description: h.L(HOME.description),
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, softwareVersion: c.cfg.version,
  };
  return (
    <Layout c={c} meta={{ title: h.L(HOME.title), description: h.L(HOME.description), jsonLd }}>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>{h.L(HOME.h1)}</h1>
            <p className="lead">{h.L(HOME.lead)}</p>
            <Cta c={c} />
          </div>
          <figure className="hero-fig">
            <div className="tl" aria-hidden="true">
              <div className="tl-row"><span className="tl-k act">{h.L(HOME.figActivity)}</span><span className="tl-track"><span className="tl-act" /></span></div>
              <div className="tl-row"><span className="tl-k vid">{h.L(HOME.figClips)}</span><span className="tl-track clips"><span className="tl-clip c1" /><span className="tl-clip c2" /><span className="tl-clip c3" /></span></div>
              <div className="tl-axis num"><span>11:41</span><span>12:15</span><span>12:46</span></div>
            </div>
            <figcaption className="small muted">{h.L(HOME.figCaption)}</figcaption>
          </figure>
        </div>
      </section>

      <section className="wrap section" aria-labelledby="how-h">
        <h2 id="how-h">{h.L(HOME.howH)}</h2>
        <ol className="steps3">
          {HOME.steps.map((s, i) => (
            <li key={i} className="card"><span className="step-n num" aria-hidden="true">{i + 1}</span><h3>{h.L(s.h)}</h3><p>{h.L(s.p)}</p></li>
          ))}
        </ol>
      </section>

      <section className="wrap section" aria-labelledby="dest-h">
        <h2 id="dest-h">{h.L(HOME.destH)}</h2>
        <p className="section-lead">{h.L(HOME.destLead)}</p>
        <ul className="cards3">
          {DESTINATIONS.map((d) => {
            const g = GUIDES.find((x) => x.dest === d.id)!;
            const entry = COMPAT.find((x) => x.destination === d.id)!;
            return (
              <li key={d.id} className="card dest-card">
                <div className="row between"><h3>{d.label}</h3><StatusPill status={entry.status} /></div>
                <p className="small muted">{t(d.platform)}</p>
                <p>{t(d.summary)}</p>
                <a className="more" href={h.rel(guidePath(g.id, c.lang))}>{h.L(UI.readGuide)}<span className="sr-only">: {g.h1[c.lang]}</span></a>
              </li>
            );
          })}
        </ul>
        <p className="small"><a href={h.pageHref('compatibility')}>{h.L(UI.seeMatrix)}</a></p>
      </section>

      <section className="wrap section" aria-labelledby="uses-h">
        <h2 id="uses-h">{h.L(HOME.usesH)}</h2>
        <ul className="cards2">
          {HOME.uses.map((u, i) => <li key={i} className="card soft"><h3>{h.L(u.h)}</h3><p>{h.L(u.p)}</p></li>)}
        </ul>
      </section>

      <section className="wrap section two-col" aria-label={`${h.L(HOME.privacyH)} · ${h.L(HOME.freeH)}`}>
        <div className="card">
          <h2 className="h3">{h.L(HOME.privacyH)}</h2>
          <p>{h.L(HOME.privacyP)}</p>
          <p className="small"><a href={h.pageHref('privacy')}>{h.L(HOME.privacyLink)}</a></p>
        </div>
        <div className="card">
          <h2 className="h3">{h.L(HOME.freeH)}</h2>
          <p>{h.L(HOME.freeP)}</p>
        </div>
      </section>

      <section className="wrap section" id="guides" aria-labelledby="guides-h">
        <h2 id="guides-h">{h.L(HOME.guidesH)}</h2>
        <GuideList c={c} ids={GUIDES.map((g) => g.id)} />
        <p className="small"><a href={h.pageHref('guides')}>{h.L(UI.seeAllGuides)}</a></p>
      </section>

      <section className="wrap section final-cta" aria-labelledby="final-h">
        <h2 id="final-h">{h.L(HOME.finalH)}</h2>
        <Cta c={c} final />
      </section>
    </Layout>
  );
}

function GuideList({ c, ids }: { c: Ctx; ids: GuideId[] }) {
  const h = helpers(c);
  return (
    <ul className="guide-list">
      {ids.map((id) => {
        const g = guideById(id);
        return <li key={id}><a href={h.rel(guidePath(id, c.lang))}><strong>{h.L(g.h1)}</strong><span className="small muted">{h.L(g.card)}</span></a></li>;
      })}
    </ul>
  );
}

// --- Guias --------------------------------------------------------------------------------------------
function CompatBox({ c, dest }: { c: Ctx; dest: DestinationId }) {
  const h = helpers(c);
  const e = COMPAT.find((x) => x.destination === dest)!;
  const d = destinationById(dest);
  return (
    <aside className="compat-box" aria-label={h.L(UI.compatStatus, { dest: d.label })}>
      <p><strong>{h.L(UI.compatStatus, { dest: d.label })}:</strong> <StatusPill status={e.status} /> <span className="small muted">{h.L(UI.updated, { date: h.date(e.updated) })}</span></p>
      <p className="small">{t(e.summary)}</p>
      <p className="small"><a href={h.pageHref('compatibility')}>{h.L(UI.seeMatrix)}</a></p>
    </aside>
  );
}

function BlockView({ c, b }: { c: Ctx; b: Block }) {
  const h = helpers(c);
  const md = (x: Tri) => <Md text={h.L(x)} href={h.href} />;
  if ('h2' in b) return <h2>{h.L(b.h2)}</h2>;
  if ('p' in b) return <p>{md(b.p)}</p>;
  if ('ul' in b) return <ul>{b.ul.map((x, i) => <li key={i}>{md(x)}</li>)}</ul>;
  if ('ol' in b) return <ol>{b.ol.map((x, i) => <li key={i}>{md(x)}</li>)}</ol>;
  if ('importSteps' in b) return <ol>{destinationById(b.importSteps).importSteps.map((s) => <li key={s}><Md text={t(s)} href={h.href} /></li>)}</ol>;
  // as observações do destino, as mesmas do app (a alternativa da matriz repetiria a primeira delas)
  if ('notes' in b) return <ul>{destinationById(b.notes).notes.map((s) => <li key={s}><Md text={t(s)} href={h.href} /></li>)}</ul>;
  if ('compat' in b) return <CompatBox c={c} dest={b.compat} />;
  if ('figure' in b) {
    return (
      <figure className="shot">
        <Insta360InfoShot />
        <figcaption className="small muted">{h.L(UI.shotCaption)}</figcaption>
      </figure>
    );
  }
  if ('table' in b) {
    return (
      <div className="table-wrap">
        <table className="small">
          <thead><tr>{b.table.head.map((x, i) => <th key={i} scope="col">{md(x)}</th>)}</tr></thead>
          <tbody>{b.table.rows.map((r, i) => <tr key={i}>{r.map((x, j) => (j === 0 ? <th key={j} scope="row">{md(x)}</th> : <td key={j}>{md(x)}</td>))}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  return <p className="callout">{md(b.callout)}</p>;
}

function AdSlot({ c }: { c: Ctx }) {
  const h = helpers(c);
  if (!adsOn(c.cfg)) return null;
  return (
    <>
      <aside className="ad-slot" aria-label={h.L(UI.ad)} data-state="ask">
        <p className="ad-label">{h.L(UI.ad)}</p>
        <div className="ad-ask">
          <p className="small">{h.L(UI.adAsk)}</p>
          <div className="row"><button type="button" className="btn small" data-ads="granted">{h.L(UI.adAllow)}</button><button type="button" className="btn small ghost" data-ads="denied">{h.L(UI.adDeny)}</button></div>
        </div>
        <div className="ad-off small muted">{h.L(UI.adOff)} <button type="button" className="link-btn" data-ads="reset">{h.L(UI.adChange)}</button></div>
        <div className="ad-box" />
      </aside>
      {/* estado definido antes de pintar, para o espaço não pular de tamanho */}
      <script dangerouslySetInnerHTML={{ __html: "try{var s=document.currentScript.previousElementSibling,v=localStorage.getItem('pacetake.ads');if(v==='granted'||v==='denied')s.setAttribute('data-state',v)}catch(e){}" }} />
    </>
  );
}

export function GuidePage({ c, g }: { c: Ctx; g: GuideDef }) {
  const h = helpers(c);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Article', headline: h.L(g.h1), description: h.L(g.description), inLanguage: HTML_LANG[c.lang],
    dateModified: c.cfg.updated, mainEntityOfPage: h.abs(h.self), publisher: { '@type': 'Organization', name: 'PaceTake', url: h.abs(sitePath(c.lang, 'home')) },
    author: c.cfg.owner ? { '@type': 'Person', name: c.cfg.owner, url: h.abs(sitePath(c.lang, 'about')) } : { '@type': 'Organization', name: 'PaceTake', url: h.abs(sitePath(c.lang, 'about')) },
  };
  return (
    <Layout c={c} meta={{ title: `${h.L(g.title)} · PaceTake`, description: h.L(g.description), jsonLd, ogType: 'article' }}>
      <article className="wrap narrow article">
        <nav className="crumbs small" aria-label={h.L(UI.crumbs)}><a href={h.pageHref('home')}>PaceTake</a> › <a href={h.pageHref('guides')}>{h.L(UI.guides)}</a></nav>
        <h1>{h.L(g.h1)}</h1>
        <p className="small muted byline"><a href={h.pageHref('about')}>{h.L(UI.byline, { owner: c.cfg.owner || h.L(UI.ownerFallback) })}</a> · {h.L(UI.updated, { date: h.date(c.cfg.updated) })}</p>
        <p className="lead">{h.L(g.lead)}</p>
        <Cta c={c} />
        {g.body.map((b, i) => <BlockView key={i} c={c} b={b} />)}
        <p className="small muted">{h.L(UI.updated, { date: h.date(c.cfg.updated) })}</p>
        <Cta c={c} final />
        <AdSlot c={c} />
        <section aria-labelledby="rel-h" className="related">
          <h2 id="rel-h">{h.L(UI.related)}</h2>
          <GuideList c={c} ids={g.related} />
        </section>
      </article>
    </Layout>
  );
}

// --- Compatibilidade ----------------------------------------------------------------------------------
export function CompatPage({ c }: { c: Ctx }) {
  const h = helpers(c);
  const P = COMPAT_PAGE;
  const md = (x: Tri) => <Md text={h.L(x)} href={h.href} />;
  return (
    <Layout c={c} meta={{ title: `${h.L(P.title)}`, description: h.L(P.description) }}>
      <div className="wrap article">
        <h1>{h.L(P.h1)}</h1>
        <p className="lead">{h.L(P.lead)}</p>

        <section aria-labelledby="legend-h" className="legend">
          <h2 id="legend-h" className="h3">{h.L(P.legendH)}</h2>
          <ul className="plain">
            {(Object.keys(P.legend) as CompatStatus[]).map((s) => <li key={s}><StatusPill status={s} /> {h.L(P.legend[s])}</li>)}
          </ul>
        </section>

        <section aria-labelledby="editors-h">
          <h2 id="editors-h">{h.L(P.editorsH)}</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">{h.L(P.colEditor)}</th><th scope="col">{h.L(P.colPlatform)}</th><th scope="col">{h.L(P.colStatus)}</th><th scope="col">{h.L(P.colUpdated)}</th></tr></thead>
              <tbody>
                {COMPAT.map((e) => {
                  const d = destinationById(e.destination);
                  return (
                    <tr key={e.destination}>
                      <th scope="row"><a href={`#${e.destination}`}>{d.label}</a></th><td>{t(d.platform)}</td><td><StatusPill status={e.status} /></td><td className="num">{h.date(e.updated)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {COMPAT.map((e) => {
            const d = destinationById(e.destination);
            const g = GUIDES.find((x) => x.dest === e.destination)!;
            return (
              <section key={e.destination} id={e.destination} className="card editor-card" aria-labelledby={`${e.destination}-h`}>
                <div className="row between"><h3 id={`${e.destination}-h`}>{d.label}</h3><StatusPill status={e.status} /></div>
                <p>{t(e.summary)}</p>
                {e.workaround && <p className="small"><strong>{h.L(P.ifFails)}:</strong> {t(e.workaround)}</p>}
                <h4>{h.L(P.testsH)}</h4>
                {e.tests.length === 0 ? <p className="small muted">{h.L(P.noTests)}</p> : (
                  <div className="table-wrap">
                    <table className="small">
                      <thead><tr><th scope="col">{h.L(P.colDate)}</th><th scope="col">{h.L(P.colVersion)}</th><th scope="col">{h.L(P.colSetup)}</th><th scope="col">{h.L(P.colImport)}</th><th scope="col">{h.L(P.colIndicators)}</th><th scope="col">{h.L(P.colOutcome)}</th></tr></thead>
                      <tbody>
                        {e.tests.map((x, i) => (
                          <tr key={i}>
                            <td className="num">{h.date(x.date)}</td><td className="num">{x.appVersion}</td>
                            <td>{[x.camera, x.recording ? t(x.recording) : '', x.device, x.editorVersion].filter(Boolean).join(' · ')}</td>
                            <td>{h.L(P.import[x.import])}</td>
                            <td>{x.indicators ? [x.indicators.start, x.indicators.middle, x.indicators.end].map((v) => h.L(v ? P.yes : P.no)).join(' / ') : '—'}</td>
                            <td>{t(x.outcome)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="small"><a href={h.rel(guidePath(g.id, c.lang))}>{h.L(UI.readGuide)}<span className="sr-only">: {g.h1[c.lang]}</span></a></p>
              </section>
            );
          })}
        </section>

        <section aria-labelledby="files-h">
          <h2 id="files-h">{h.L(P.filesH)}</h2>
          <p>{h.L(P.filesLead)}</p>
          <dl className="kv-list">{P.files.map((f, i) => <div key={i}><dt>{h.L(f.k)}</dt><dd>{md(f.v)}</dd></div>)}</dl>
        </section>

        <section aria-labelledby="unsup-h">
          <h2 id="unsup-h">{h.L(P.unsupportedH)}</h2>
          <dl className="kv-list">{P.unsupported.map((f, i) => <div key={i}><dt><StatusPill status="nao-suportado" /> {h.L(f.k)}</dt><dd>{md(f.v)}</dd></div>)}</dl>
        </section>

        <section aria-labelledby="known-h">
          <h2 id="known-h">{h.L(P.knownH)}</h2>
          <dl className="kv-list">{P.known.map((f, i) => <div key={i}><dt>{h.L(f.k)}</dt><dd>{md(f.v)}</dd></div>)}</dl>
        </section>

        <section aria-labelledby="report-h" className="card soft">
          <h2 id="report-h" className="h3">{h.L(P.reportH)}</h2>
          <p>{h.L(P.reportP)}</p>
        </section>
        <Cta c={c} final />
      </div>
    </Layout>
  );
}

// --- Privacidade --------------------------------------------------------------------------------------
export function PrivacyPage({ c }: { c: Ctx }) {
  const h = helpers(c);
  const P = PRIVACY_PAGE;
  const md = (x: Tri, vars?: Record<string, string | number>) => <Md text={h.L(x, vars)} href={h.href} />;
  const stats = !!c.cfg.analytics.siteId;
  const mode = c.cfg.analytics.consent;
  const contact = c.cfg.contact;
  const contactNode = contact.includes('@') ? <a href={`mailto:${contact}`}>{contact}</a> : contact.startsWith('https://') ? <a href={contact}>{contact}</a> : contact;
  return (
    <Layout c={c} meta={{ title: `${h.L(P.title)}`, description: h.L(P.description) }}>
      <div className="wrap narrow article">
        <h1>{h.L(P.h1)}</h1>
        <p className="lead">{h.L(P.lead)}</p>
        <h2>{h.L(P.filesH)}</h2>
        <ul>{P.files.map((x, i) => <li key={i}>{md(x)}</li>)}</ul>

        <h2 id="stats">{h.L(P.statsH)}</h2>
        {!stats ? !c.cfg.google && <p>{h.L(P.statsOff)}</p> : (
          <>
            <p>{md(P.statsIntro[mode])}</p>
            {P.statsOn.map((x, i) => <p key={i}>{md(x)}</p>)}
            <p>{md(P.statsBasis[mode], { months: c.cfg.analytics.retentionMonths })}</p>
            <div className="card soft consent-box" data-consent-box="analytics">
              <p>{h.L(P.statsState)} <strong data-consent-state>{mode === 'optout' ? h.L(P.stateOn) : h.L(P.stateAsk)}</strong></p>
              <div className="row"><button type="button" className="btn small" data-consent="granted">{h.L(P.allow)}</button><button type="button" className="btn small ghost" data-consent="denied">{h.L(P.revoke)}</button></div>
            </div>
          </>
        )}

        {c.cfg.google && (
          <>
            <h3 id="google-analytics">{h.L(P.gaH)}</h3>
            {P.ga.map((x, i) => <p key={i}>{md(x)}</p>)}
            <div className="card soft consent-box" data-consent-box="google">
              <p>{h.L(P.gaState)} <strong data-ga-state>{h.L(P.stateAsk)}</strong></p>
              <div className="row"><button type="button" className="btn small" data-ga="granted">{h.L(P.allow)}</button><button type="button" className="btn small ghost" data-ga="denied">{h.L(P.revoke)}</button></div>
            </div>
          </>
        )}

        <h2>{h.L(P.feedbackH)}</h2>
        <p>{h.L(stats ? P.feedbackOn : P.feedbackOff)}</p>

        <h2 id="ads">{h.L(P.adsH)}</h2>
        {!c.cfg.ads.client ? <p>{h.L(P.adsOff)}</p> : (
          <>
            <p>{md(P.adsIntro)}</p>
            <ul>{P.adsGoogle.map((x, i) => <li key={i}>{md(x)}</li>)}</ul>
            {adsOn(c.cfg) && (
              <div className="card soft consent-box" data-consent-box="ads">
                <p>{h.L(P.adsState)} <strong data-ads-state>{h.L(P.stateAsk)}</strong></p>
                <p className="small muted">{h.L(P.adsChoice)}</p>
                <div className="row"><button type="button" className="btn small" data-ads="granted">{h.L(P.allow)}</button><button type="button" className="btn small ghost" data-ads="denied">{h.L(P.revoke)}</button></div>
              </div>
            )}
          </>
        )}

        <h2 id="cookies">{h.L(P.cookiesH)}</h2>
        {(c.cfg.google ? P.cookiesGa : P.cookiesP).map((x, i) => <p key={i}>{h.L(x)}</p>)}

        {c.cfg.supportUrl && <><h2>{h.L(P.supportH)}</h2><p>{h.L(P.supportP)}</p></>}
        <h2>{h.L(P.hostH)}</h2>
        <p>{h.L(P.hostP)}</p>
        <h2>{h.L(P.linksH)}</h2>
        <p>{h.L(P.linksP)}</p>
        <h2>{h.L(P.rightsH)}</h2>
        <p>{md(P.rightsP)}</p>
        <h2>{h.L(P.changesH)}</h2>
        <p>{h.L(P.changesP)}</p>
        <h2>{h.L(P.contactH)}</h2>
        {contact ? <p>{h.L(P.contactP, { contact: '' })}{contactNode}</p> : <p>{md(P.contactPage)}</p>}
        <p className="small muted">{h.L(UI.updated, { date: h.date(c.cfg.updated) })}</p>
      </div>
    </Layout>
  );
}

// --- Índice de guias ----------------------------------------------------------------------------------
export function GuidesIndexPage({ c }: { c: Ctx }) {
  const h = helpers(c);
  const P = GUIDES_PAGE;
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: h.L(P.h1), description: h.L(P.description), inLanguage: HTML_LANG[c.lang], url: h.abs(h.self),
    hasPart: GUIDES.map((g) => ({ '@type': 'Article', headline: h.L(g.h1), url: h.abs(guidePath(g.id, c.lang)) })),
  };
  return (
    <Layout c={c} meta={{ title: h.L(P.title), description: h.L(P.description), jsonLd }}>
      <div className="wrap article">
        <nav className="crumbs small" aria-label={h.L(UI.crumbs)}><a href={h.pageHref('home')}>PaceTake</a> › {h.L(UI.guides)}</nav>
        <h1>{h.L(P.h1)}</h1>
        <p className="lead">{h.L(P.lead)}</p>
        {GUIDE_GROUP_ORDER.map((grp) => {
          const ids = GUIDES.filter((g) => g.group === grp).map((g) => g.id);
          if (!ids.length) return null;
          return (
            <section key={grp} aria-labelledby={`g-${grp}`} className="guide-group">
              <h2 id={`g-${grp}`}>{h.L(P.groups[grp])}</h2>
              <GuideList c={c} ids={ids} />
            </section>
          );
        })}
        <Cta c={c} final />
      </div>
    </Layout>
  );
}

// --- Sobre --------------------------------------------------------------------------------------------
export function AboutPage({ c }: { c: Ctx }) {
  const h = helpers(c);
  const P = ABOUT_PAGE;
  const md = (x: Tri, vars?: Record<string, string | number>) => <Md text={h.L(x, vars)} href={h.href} />;
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'AboutPage', name: h.L(P.title), description: h.L(P.description), inLanguage: HTML_LANG[c.lang], url: h.abs(h.self),
    about: { '@type': 'WebApplication', name: 'PaceTake', url: h.abs(sitePath(c.lang, 'home')) },
    ...(c.cfg.owner ? { author: { '@type': 'Person', name: c.cfg.owner } } : {}),
  };
  return (
    <Layout c={c} meta={{ title: h.L(P.title), description: h.L(P.description), jsonLd }}>
      <div className="wrap narrow article">
        <h1>{h.L(P.h1)}</h1>
        <p className="lead">{h.L(P.lead)}</p>
        <h2>{h.L(P.whoH)}</h2>
        <p>{c.cfg.owner ? md(P.whoNamed, { owner: c.cfg.owner, repo: c.cfg.repoUrl }) : md(P.whoAnon, { repo: c.cfg.repoUrl })}</p>
        <h2>{h.L(P.whyH)}</h2>
        {P.why.map((x, i) => <p key={i}>{md(x)}</p>)}
        <h2>{h.L(P.principlesH)}</h2>
        <ul>{P.principles.map((x, i) => <li key={i}>{md(x)}</li>)}</ul>
        <h2>{h.L(P.fundingH)}</h2>
        <p>{h.L(P.funding)}</p>
        <h2>{h.L(P.independenceH)}</h2>
        <p>{h.L(P.independence)}</p>
        <h2>{h.L(P.talkH)}</h2>
        <p>{md(P.talk)}</p>
        <Cta c={c} final />
      </div>
    </Layout>
  );
}

// --- Contato ------------------------------------------------------------------------------------------
export function ContactPage({ c }: { c: Ctx }) {
  const h = helpers(c);
  const P = CONTACT_PAGE;
  const md = (x: Tri, vars?: Record<string, string | number>) => <Md text={h.L(x, vars)} href={h.href} />;
  const contact = c.cfg.contact;
  const email = contact.includes('@');
  const issues = `${c.cfg.repoUrl}/issues`;
  const jsonLd = { '@context': 'https://schema.org', '@type': 'ContactPage', name: h.L(P.title), description: h.L(P.description), inLanguage: HTML_LANG[c.lang], url: h.abs(h.self) };
  return (
    <Layout c={c} meta={{ title: h.L(P.title), description: h.L(P.description), jsonLd }}>
      <div className="wrap narrow article">
        <h1>{h.L(P.h1)}</h1>
        <p className="lead">{h.L(P.lead)}</p>
        {contact && (
          <>
            <h2>{h.L(P.emailH)}</h2>
            <p>{h.L(P.email)} {email ? <a href={`mailto:${contact}`}>{contact}</a> : <a href={contact}>{contact}</a>}.</p>
          </>
        )}
        <h2>{h.L(P.issuesH)}</h2>
        <p>{md(P.issues, { issues })}</p>
        <h2>{h.L(P.includeH)}</h2>
        <ul>{P.include.map((x, i) => <li key={i}>{h.L(x)}</li>)}</ul>
        <p className="callout">{h.L(P.privacyNote)}</p>
      </div>
    </Layout>
  );
}

// --- Termos -------------------------------------------------------------------------------------------
export function TermsPage({ c }: { c: Ctx }) {
  const h = helpers(c);
  const P = TERMS_PAGE;
  const md = (x: Tri) => <Md text={h.L(x, { repo: c.cfg.repoUrl })} href={h.href} />;
  return (
    <Layout c={c} meta={{ title: h.L(P.title), description: h.L(P.description) }}>
      <div className="wrap narrow article">
        <h1>{h.L(P.h1)}</h1>
        <p className="lead">{h.L(P.lead)}</p>
        {P.sections.map((x, i) => <section key={i}><h2>{h.L(x.h)}</h2><p>{md(x.p)}</p></section>)}
        <p className="small muted">{h.L(UI.updated, { date: h.date(c.cfg.updated) })}</p>
      </div>
    </Layout>
  );
}

// --- Apoio --------------------------------------------------------------------------------------------
export function SupportPage({ c }: { c: Ctx }) {
  const h = helpers(c);
  const P = SUPPORT_PAGE;
  const platform = platformName(c.cfg.supportUrl);
  return (
    <Layout c={c} meta={{ title: `${h.L(P.title)}`, description: h.L(P.description) }}>
      <div className="wrap narrow article">
        <h1>{h.L(P.h1)}</h1>
        <p className="lead">{h.L(P.lead)}</p>
        <p>{h.L(P.why)}</p>
        <p><a className="btn primary big" href={c.cfg.supportUrl} rel="noopener">{h.L(P.button, { platform })}</a></p>
        <p className="small muted">{h.L(P.note, { platform })}</p>
      </div>
    </Layout>
  );
}

// --- 404 ----------------------------------------------------------------------------------------------
/**
 * Página de erro. O GitHub Pages a serve em qualquer endereço que não existe, em qualquer profundidade, então
 * os links partem da raiz do site oficial (o caminho do SITE_URL, em geral só "/"), sem o domínio: assim a página
 * funciona em http e em https e não depende do certificado.
 */
export function NotFoundPage({ c }: { c: Ctx }) {
  const base = new URL(c.cfg.siteUrl).pathname.replace(/\/+$/, '');
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{`${NOT_FOUND.title.pt} · PaceTake`}</title>
        <link rel="icon" type="image/svg+xml" href={`${base}/${c.assets.icon}`} />
        <link rel="stylesheet" href={`${base}/${c.assets.css}`} />
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body>
        <main id="main" className="wrap narrow article not-found">
          <a className="logo" href={`${base}/`}><AppIcon size={34} /><span className="word">PaceTake</span></a>
          {SITE_LANGS.map((l) => (
            <section key={l} lang={HTML_LANG[l]}>
              <h1 className={l === 'pt' ? '' : 'h3'}>{NOT_FOUND.title[l]}</h1>
              <p>{NOT_FOUND.p[l]} <a href={`${base}/${sitePath(l, 'home')}`}>{NOT_FOUND.home[l]}</a> · <a href={`${base}/${APP_PATH}?lang=${l}`}>{UI.cta[l]}</a></p>
            </section>
          ))}
        </main>
      </body>
    </html>
  );
}
