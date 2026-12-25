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

  async function avaa(koodi) {
    tila.textContent = 'Avataan peliä…';
    let salattu;
    try {
      const vastaus = await fetch('peli.bin', { cache: 'no-cache' });
      if (!vastaus.ok) throw new Error(vastaus.status);
      salattu = await vastaus.arrayBuffer();
    } catch { tila.textContent = 'Peliä ei saatu ladattua. Tarkista verkkoyhteys ja yritä uudelleen.'; return; }
    let pakattu;
    try {
      const tiiviste = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(koodi));
      const avain = await crypto.subtle.importKey('raw', tiiviste, 'AES-GCM', false, ['decrypt']);
      pakattu = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: salattu.slice(0, 12) }, avain, salattu.slice(12));
    } catch { muisti.poista(); tila.textContent = 'Avauskoodi ei kelpaa. Tarkista koodi.'; return; }
    let sivu;
    try { sivu = await new Response(new Blob([pakattu]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
    catch { tila.textContent = 'Selain on liian vanha. Päivitä selain ja yritä uudelleen.'; return; }
    muisti.kirjoita(koodi);
    document.open(); document.write(sivu); document.close();
  }

  document.getElementById('lomake').addEventListener('submit', e => { e.preventDefault(); avaa(siisti(kentta.value)); });
  const linkista = siisti(location.hash.slice(1));
  if (location.hash) history.replaceState(null, '', location.pathname);
  const koodi = linkista || muisti.lue();
  if (koodi) avaa(koodi);
})();
