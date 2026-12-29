// Script das páginas públicas (início, guias, compatibilidade, privacidade). O conteúdo não depende dele:
// cuida só das estatísticas anônimas (RF-13), do Google Analytics e dos anúncios opcionais nos guias (RF-16), desligados
// quando o site não tem as contas configuradas. Mesmas regras do app (src/analytics/index.ts).
(function () {
  'use strict';
  var cfgEl = document.getElementById('pt-config');
  if (!cfgEl) return;
  var cfg;
  try { cfg = JSON.parse(cfgEl.textContent || '{}'); } catch (e) { return; }

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } },
  };
  var official = location.hostname === cfg.host || location.hostname === 'www.' + cfg.host;
  var gpc = navigator.globalPrivacyControl === true;

  // --- Estatísticas anônimas (Umami, sem cookies) -------------------------------------------------
  var A = cfg.analytics;
  var A_KEY = 'pacetake.analytics';
  function tracking() {
    if (!A || !official || gpc) return false;
    var c = store.get(A_KEY);
    return A.mode === 'optout' ? c !== 'denied' : c === 'granted';
  }
  function referrer() {
    try {
      if (!document.referrer) return '';
      var r = new URL(document.referrer);
      return r.hostname === location.hostname ? '' : r.origin;
    } catch (e) { return ''; }
  }
  function pageview() {
    if (!tracking()) return;
    var body = {
      type: 'event',
      payload: {
        website: A.siteId, hostname: location.hostname, language: navigator.language || '', screen: screen.width + 'x' + screen.height,
        title: document.title, url: cfg.path, referrer: referrer(),
      },
    };
    try {
      fetch(A.endpoint, {
        method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' },
        keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', mode: 'cors',
      }).catch(function () {});
    } catch (e) { /* estatística perdida não afeta a página */ }
  }
  pageview();

  var statsBox = document.querySelector('[data-consent-box="analytics"]');
  function showStats() {
    if (!statsBox) return;
    var el = statsBox.querySelector('[data-consent-state]');
    var c = store.get(A_KEY);
    var L = cfg.labels;
    el.textContent = gpc ? L.gpc : c === 'denied' ? L.off : c === 'granted' ? L.on : A && A.mode === 'optout' ? L.on : L.ask;
  }
  if (statsBox) {
    statsBox.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-consent]');
      if (!b) return;
      store.set(A_KEY, b.getAttribute('data-consent'));
      showStats();
    });
    showStats();
  }

  // --- Google Analytics (contêiner GTM), só depois de a pessoa permitir; nunca na ferramenta -----------------
  var G = cfg.google;
  var G_KEY = 'pacetake.google';
  var gLoaded = false;
  function loadGoogle() {
    if (gLoaded || !official || gpc) return;
    gLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // a permissão vale só para as estatísticas: os cookies de publicidade continuam negados
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('js', new Date());
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(G.id);
    document.head.appendChild(s);
  }
  function clearGoogleCookies() {
    var parts = location.hostname.split('.');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      var end = '=; Max-Age=0; path=/';
      document.cookie = name + end;
      for (var i = 0; i < parts.length - 1; i++) document.cookie = name + end + '; domain=.' + parts.slice(i).join('.');
    });
  }
  function showGoogle() {
    var v = store.get(G_KEY);
    var ask = document.querySelector('[data-ga-ask]');
    if (ask) ask.hidden = !official || gpc || v === 'granted' || v === 'denied';
    var el = document.querySelector('[data-ga-state]');
    if (el) el.textContent = gpc ? cfg.labels.gpc : v === 'granted' ? cfg.labels.on : v === 'denied' ? cfg.labels.off : cfg.labels.ask;
    if (v === 'granted') loadGoogle();
  }
  if (G) {
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-ga]');
      if (!b) return;
      var v = b.getAttribute('data-ga');
      store.set(G_KEY, v);
      showGoogle();
      // sem armazenamento, a resposta vale só nesta página
      var ask = document.querySelector('[data-ga-ask]');
      if (ask) ask.hidden = true;
      if (v === 'granted') loadGoogle();
      if (v === 'denied') {
        if (gLoaded) window.gtag('consent', 'update', { analytics_storage: 'denied' });
        clearGoogleCookies();
        // recarrega para tirar da página o script que já estava rodando
        if (gLoaded) location.reload();
      }
    });
    showGoogle();
  }

  // --- Anúncios nos guias (AdSense), só depois de a pessoa permitir ------------------------------------
  var AD = cfg.ads;
  var AD_KEY = 'pacetake.ads';
  var adsLoaded = false;
  function loadAds() {
    if (!AD || !official || adsLoaded) return;
    var slots = document.querySelectorAll('.ad-slot .ad-box');
    if (!slots.length) return;
    adsLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(AD.client);
    document.head.appendChild(s);
    for (var i = 0; i < slots.length; i++) {
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', AD.client);
      ins.setAttribute('data-ad-slot', AD.slot);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      slots[i].appendChild(ins);
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    }
  }
  function showAds() {
    var v = store.get(AD_KEY);
    var state = v === 'granted' || v === 'denied' ? v : 'ask';
    var slots = document.querySelectorAll('.ad-slot');
    for (var i = 0; i < slots.length; i++) slots[i].setAttribute('data-state', state);
    var el = document.querySelector('[data-ads-state]');
    if (el) el.textContent = state === 'granted' ? cfg.labels.on : state === 'denied' ? cfg.labels.off : cfg.labels.ask;
    if (state === 'granted') loadAds();
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-ads]');
    if (!b) return;
    var v = b.getAttribute('data-ads');
    if (v === 'reset') { try { localStorage.removeItem(AD_KEY); } catch (e) { /* idem */ } }
    else store.set(AD_KEY, v);
    showAds();
  });
  if (AD) showAds();
})();
