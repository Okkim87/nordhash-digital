'use strict';
/* Nimetön palautelaatikko. Lomake tulee jokaiseen elementtiin, jossa on data-palaute="mistä palaute tuli". */
(() => {
  const osoite = (document.querySelector('meta[name=pikkurata-palvelin]')?.content || '').replace(/\/$/, '');
  document.querySelectorAll('[data-palaute]').forEach((kohta, i) => {
    if (!osoite) { kohta.hidden = true; return; }
    const tee = (n, a, t) => { const e = Object.assign(document.createElement(n), a); if (t) e.textContent = t; return e; };
    const lomake = tee('form', { className: 'palaute' }), id = 'palauteTeksti' + i;
    const kentta = tee('textarea', { id, maxLength: 1000, rows: 4, required: true }), nappi = tee('button', { type: 'submit', className: 'sivu btn' }, 'Lähetä palaute'), tila = tee('p', { className: 'ala small' });
    tila.setAttribute('role', 'status'); kentta.addEventListener('keydown', e => e.stopPropagation()); // pelin näppäimet eivät saa napata kirjoitusta
    lomake.append(tee('label', { htmlFor: id }, 'Mikä toimi, mikä ei, mitä toivot lisää?'), kentta, tee('p', { className: 'ala small' }, 'Palaute on nimetön. Älä kirjoita nimiä tai yhteystietoja, sillä emme voi vastata.'), nappi, tila);
    lomake.addEventListener('submit', async e => {
      e.preventDefault(); const teksti = kentta.value.trim(); if (teksti.length < 3) { tila.textContent = 'Kirjoita ensin palaute.'; return; }
      nappi.disabled = true; tila.textContent = 'Lähetetään…';
      try {
        const v = await fetch(osoite + '/palaute', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ teksti, mista: kohta.dataset.palaute }) });
        if (v.status === 429) tila.textContent = 'Palautteita tuli juuri nyt liikaa. Yritä myöhemmin uudelleen.'; else if (!v.ok) throw 0; else { kentta.value = ''; tila.textContent = 'Kiitos! Palaute tuli perille.'; }
      } catch { tila.textContent = 'Palautetta ei saatu lähetettyä. Yritä hetken päästä uudelleen.'; }
      nappi.disabled = false;
    });
    kohta.append(lomake);
  });
})();
