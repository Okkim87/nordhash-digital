'use strict';
// Koko pelin osto: tilaus pelipalvelimelle, maksu SumUpin sivulla ja paluu tänne osoitteella ?tilaus=…
(() => {
  const $ = id => document.getElementById(id), PALVELIN = document.querySelector('meta[name=pikkurata-palvelin]').content;
  const muisti = {
    lue(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
    kirjoita(k, v) { try { localStorage.setItem(k, v); } catch { /* tallennus ei käytössä */ } },
    poista(k) { try { localStorage.removeItem(k); } catch { /* sama */ } },
  };
  const KOODI = 'pikkurata.avauskoodi', TILAUS = 'pikkurata.tilaus';
  const kerro = (teksti, virhe = false) => { $('tila').textContent = teksti; $('tila').classList.toggle('virhe', virhe); };
  const nayta = id => { for (const x of ['kiinni', 'osto', 'valmis', 'uudelleen']) $(x).hidden = x !== id; };
  async function pyyda(polku, data) {
    const v = await fetch(PALVELIN + '/maksu' + polku, data && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    return { status: v.status, ...await v.json() };
  }

  async function lomake(viesti = '') {
    let t;
    try { t = await pyyda('/tila'); } catch { kerro('Ostosivua ei saatu ladattua. Tarkista verkkoyhteys ja päivitä sivu.', true); return; }
    kerro(viesti, !!viesti);
    // Testitilassa ostaa voi vain selaimella, jossa on ylläpidon oma koodi.
    const auki = t.myynti === 'auki' || t.myynti === 'testi' && muisti.lue(KOODI).length === 24;
    nayta(auki ? 'osto' : 'kiinni'); if (!auki) return;
    $('testi').hidden = t.myynti !== 'testi';
    $('hinta').textContent = t.hinta.toFixed(2).replace('.', ',') + ' €'; $('alv').textContent = t.alv;
    $('maksa').textContent = `Tilaa ja maksa ${$('hinta').textContent}`;
  }

  $('lomake').addEventListener('submit', async e => {
    e.preventDefault(); $('maksa').disabled = true; kerro('Avataan maksusivua…');
    const VIRHEET = { sahkoposti: 'Tarkista sähköpostiosoite.', ehdot: 'Hyväksy molemmat kohdat ennen maksamista.', kiinni: 'Myynti ei ole juuri nyt auki.', liikaa: 'Liian monta yritystä. Odota minuutti ja yritä uudelleen.' };
    try {
      const testi = $('testi').hidden ? {} : { avauskoodi: muisti.lue(KOODI) };
      const t = await pyyda('/osta', { sahkoposti: $('sahkoposti').value, ehdot: $('ehdot').checked, heti: $('heti').checked, ...testi });
      if (t.maksusivu) { muisti.kirjoita(TILAUS, t.tilaus); location.assign(t.maksusivu); return; }
      kerro(VIRHEET[t.virhe] ?? 'Maksupalvelu ei vastaa. Rahaa ei veloitettu. Yritä hetken päästä uudelleen.', true);
    } catch { kerro('Maksusivua ei saatu avattua. Rahaa ei veloitettu. Tarkista verkkoyhteys.', true); }
    $('maksa').disabled = false;
  });
  // Selaimen takaisin-nappi voi palauttaa sivun muistista, jolloin nappi olisi yhä lukossa.
  addEventListener('pageshow', e => { if (e.persisted) { $('maksa').disabled = false; kerro(''); } });

  /** Odottaa maksun vahvistumista noin minuutin. */
  async function seuraa(tilaus, kertoja = 20) {
    nayta(); kerro('Tarkistetaan maksua…');
    for (let i = 0; i < kertoja; i++) {
      if (i) await new Promise(r => setTimeout(r, 3000));
      let t; try { t = await pyyda('/tilaus', { tilaus }); } catch { continue; }
      if (t.tila === 'maksettu') return valmis(t);
      if (t.status === 404) { muisti.poista(TILAUS); return lomake('Tilausta ei löytynyt.'); }
      if (t.tila === 'suljettu') { muisti.poista(TILAUS); return lomake('Tämä tilaus on suljettu. Kysy lisää sähköpostilla.'); }
      if (t.tila === 'epaonnistui' || t.tila === 'rauennut') { muisti.poista(TILAUS); return lomake('Maksu ei onnistunut. Voit yrittää uudelleen.'); }
    }
    nayta('uudelleen'); kerro('Maksua ei ole vielä vahvistettu. Jos maksoit, tarkista hetken päästä uudelleen. Koodi tulee myös sähköpostiisi.');
  }
  function valmis(t) {
    muisti.poista(TILAUS); nayta('valmis'); kerro(''); $('otsikko').textContent = 'Peli on sinun';
    $('koodi').textContent = t.koodi; $('osoite').textContent = t.sahkoposti; $('nro').textContent = t.nro; $('testi').hidden = !t.testi;
    // Ylläpidon oma 24 merkin koodi säilyy testioston jälkeen.
    if (muisti.lue(KOODI).length !== 24) muisti.kirjoita(KOODI, t.koodi.replace(/-/g, ''));
  }
  $('kopioi').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('koodi').textContent); $('kopioi').textContent = 'Kopioitu'; } catch { kerro('Kopiointi ei onnistunut. Valitse koodi ja kopioi se itse.', true); } });

  const osoitteesta = new URLSearchParams(location.search).get('tilaus'), tilaus = osoitteesta || muisti.lue(TILAUS);
  if (osoitteesta) { muisti.kirjoita(TILAUS, osoitteesta); history.replaceState(null, '', location.pathname); }
  $('uudelleen').firstElementChild.addEventListener('click', () => seuraa(muisti.lue(TILAUS) || tilaus));
  // Kesken jäänyt tilaus tarkistetaan kerran, jos ostaja palasi itse maksusivulta.
  if (osoitteesta) seuraa(tilaus); else if (tilaus) pyyda('/tilaus', { tilaus }).then(t => t.tila === 'maksettu' ? valmis(t) : lomake(), () => lomake()); else lomake();
})();
