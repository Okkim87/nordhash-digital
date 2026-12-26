'use strict';
// Peli on salattuna tiedostossa peli.bin (AES-GCM). 24 merkin koodi on pelin avain, eikä sitä lähetetä minnekään.
// Ostajan 16 merkin koodi vaihdetaan avaimeen pelipalvelimella. Avain jää selaimeen, jotta peli aukeaa myös palvelimen häiriön aikana.
(() => {
  const MUISTI = 'pikkurata.avauskoodi', AVAIN = 'pikkurata.peliavain', PALVELIN = document.querySelector('meta[name=pikkurata-palvelin]').content;
  const tila = document.getElementById('tila'), kentta = document.getElementById('koodi');
  const siisti = s => s.toUpperCase().replace(/[^A-Z2-7]/g, '');
  const muisti = {
    lue(nimi) { try { return localStorage.getItem(nimi) || ''; } catch { return ''; } },
    kirjoita(nimi, k) { try { localStorage.setItem(nimi, k); } catch { /* tallennus ei käytössä */ } },
    poista() { try { localStorage.removeItem(MUISTI); localStorage.removeItem(AVAIN); } catch { /* sama */ } },
  };

  // Palauttaa pelin avaimen, tyhjän jos koodi ei kelpaa, tai null jos palvelin ei vastaa eikä avain ole tallessa.
  async function haeAvain(koodi) {
    if (koodi.length !== 16) return koodi;
    try {
      const v = await fetch(PALVELIN + '/maksu/avaa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ koodi }) });
      if (v.ok) { const { avain } = await v.json(); muisti.kirjoita(AVAIN, avain); return avain; }
      if (v.status === 404) return '';
    } catch { /* ei yhteyttä */ }
    return koodi === muisti.lue(MUISTI) && muisti.lue(AVAIN) || null;
  }

  // Kun koodi on jo tallessa, kenttää ei näytetä turhaan. Se palaa näkyviin, jos avaus epäonnistuu.
  const naytaSyotto = nakyy => { for (const id of ['syotto', 'demolinkki']) document.getElementById(id).hidden = !nakyy; document.getElementById('muistissa').hidden = nakyy; };
  const virhe = teksti => { naytaSyotto(true); tila.textContent = teksti; };

  async function avaa(koodi) {
    tila.textContent = 'Avataan peliä…';
    const avaus = await haeAvain(koodi);
    if (avaus === null) { virhe('Avauskoodia ei voitu tarkistaa juuri nyt. Yritä hetken päästä uudelleen.'); return; }
    let salattu;
    try {
      const vastaus = await fetch('peli.bin', { cache: 'no-cache' });
      if (!vastaus.ok) throw new Error(vastaus.status);
      salattu = await vastaus.arrayBuffer();
    } catch { virhe('Peliä ei saatu ladattua. Tarkista verkkoyhteys ja päivitä sivu.'); return; }
    let pakattu;
    try {
      const tiiviste = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(avaus));
      const avain = await crypto.subtle.importKey('raw', tiiviste, 'AES-GCM', false, ['decrypt']);
      pakattu = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: salattu.slice(0, 12) }, avain, salattu.slice(12));
    } catch { muisti.poista(); virhe('Avauskoodi ei kelpaa. Tarkista koodi.'); return; }
    let sivu;
    try { sivu = await new Response(new Blob([pakattu]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
    catch { virhe('Selain on liian vanha. Päivitä selain ja yritä uudelleen.'); return; }
    muisti.kirjoita(MUISTI, koodi);
    document.open(); document.write(sivu); document.close();
  }

  document.getElementById('lomake').addEventListener('submit', e => { e.preventDefault(); avaa(siisti(kentta.value)); });
  // #aja-ABCDE on nettikisan huone, ei avauskoodi. Se jää osoitteeseen pelin luettavaksi.
  const huone = /^#(aja|katso)-/i.test(location.hash), linkista = huone ? '' : siisti(location.hash.slice(1));
  if (location.hash && !huone) history.replaceState(null, '', location.pathname);
  const koodi = linkista || muisti.lue(MUISTI);
  if (koodi) { naytaSyotto(false); avaa(koodi); }
})();
