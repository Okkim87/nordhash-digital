// Google Analytics 4. Googlen skripti ladataan vasta, kun kävijä on hyväksynyt sen.
(() => {
  const ID = 'G-F93778VN28';
  const AVAIN = 'pikkurata.analytiikka.v1';
  const KESTO_S = 180 * 24 * 60 * 60;
  const EI = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  let ladattu = false;

  window['ga-disable-' + ID] = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', EI);

  function lueValinta() {
    try {
      const v = JSON.parse(localStorage.getItem(AVAIN));
      if (v && ['kylla', 'ei'].includes(v.valinta) && v.vanhenee > Date.now()) return v.valinta;
    } catch { /* tallennustila ei ole käytössä */ }
    return null;
  }

  function poistaEvasteet() {
    const nimet = document.cookie.split(';').map((c) => c.trim().split('=')[0]).filter((n) => /^_ga(_|$)/.test(n));
    for (const n of nimet) {
      for (const d of ['', '; Domain=' + location.hostname, '; Domain=.' + location.hostname]) {
        document.cookie = n + '=; Max-Age=0; Path=/' + d;
      }
    }
  }

  function lataa() {
    if (ladattu) return;
    ladattu = true;
    window['ga-disable-' + ID] = false;
    window.gtag('consent', 'update', { ...EI, analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: KESTO_S,
      cookie_update: false,
      page_location: location.origin + location.pathname,
    });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.append(s);
  }

  const kysely = document.getElementById('evastekysely');
  const asetukset = document.getElementById('evasteasetukset');
  const valinta = lueValinta();
  asetukset.hidden = false;
  kysely.hidden = valinta !== null;
  if (valinta === 'kylla') lataa(); else poistaEvasteet();

  asetukset.addEventListener('click', () => { kysely.hidden = false; kysely.querySelector('button').focus(); });
  kysely.addEventListener('click', (e) => {
    const uusi = e.target.dataset.valinta;
    if (!uusi) return;
    try { localStorage.setItem(AVAIN, JSON.stringify({ valinta: uusi, vanhenee: Date.now() + KESTO_S * 1000 })); } catch { /* valinta koskee vain tätä sivua */ }
    kysely.hidden = true;
    asetukset.focus({ preventScroll: true });
    if (uusi === 'kylla') return lataa();
    window['ga-disable-' + ID] = true;
    poistaEvasteet();
    if (ladattu) location.reload();   // poistaa jo ladatun skriptin sivulta
  });
})();
