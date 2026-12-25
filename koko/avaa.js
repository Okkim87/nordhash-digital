'use strict';
// Peli on salattuna tiedostossa peli.bin (AES-GCM). Avain lasketaan avauskoodista, eikä koodia lähetetä minnekään.
(() => {
  const MUISTI = 'pikkurata.avauskoodi';
  const tila = document.getElementById('tila'), kentta = document.getElementById('koodi');
  const siisti = s => s.toUpperCase().replace(/[^A-Z2-7]/g, '');
  const muisti = {
    lue() { try { return localStorage.getItem(MUISTI) || ''; } catch { return ''; } },
    kirjoita(k) { try { localStorage.setItem(MUISTI, k); } catch { /* tallennus ei käytössä */ } },
    poista() { try { localStorage.removeItem(MUISTI); } catch { /* sama */ } },
  };

  // Kun koodi on jo tallessa, kenttää ei näytetä turhaan. Se palaa näkyviin, jos avaus epäonnistuu.
  const naytaSyotto = nakyy => { for (const id of ['syotto', 'demolinkki']) document.getElementById(id).hidden = !nakyy; document.getElementById('muistissa').hidden = nakyy; };
  const virhe = teksti => { naytaSyotto(true); tila.textContent = teksti; };

  async function avaa(koodi) {
    tila.textContent = 'Avataan peliä…';
    let salattu;
    try {
      const vastaus = await fetch('peli.bin', { cache: 'no-cache' });
      if (!vastaus.ok) throw new Error(vastaus.status);
      salattu = await vastaus.arrayBuffer();
    } catch { virhe('Peliä ei saatu ladattua. Tarkista verkkoyhteys ja päivitä sivu.'); return; }
    let pakattu;
    try {
      const tiiviste = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(koodi));
      const avain = await crypto.subtle.importKey('raw', tiiviste, 'AES-GCM', false, ['decrypt']);
      pakattu = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: salattu.slice(0, 12) }, avain, salattu.slice(12));
    } catch { muisti.poista(); virhe('Avauskoodi ei kelpaa. Tarkista koodi.'); return; }
    let sivu;
    try { sivu = await new Response(new Blob([pakattu]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
    catch { virhe('Selain on liian vanha. Päivitä selain ja yritä uudelleen.'); return; }
    muisti.kirjoita(koodi);
    document.open(); document.write(sivu); document.close();
  }

  document.getElementById('lomake').addEventListener('submit', e => { e.preventDefault(); avaa(siisti(kentta.value)); });
  // #aja-ABCDE on nettikisan huone, ei avauskoodi. Se jää osoitteeseen pelin luettavaksi.
  const huone = /^#(aja|katso)-/i.test(location.hash), linkista = huone ? '' : siisti(location.hash.slice(1));
  if (location.hash && !huone) history.replaceState(null, '', location.pathname);
  const koodi = linkista || muisti.lue();
  if (koodi) { naytaSyotto(false); avaa(koodi); }
})();
