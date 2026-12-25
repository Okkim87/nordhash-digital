// Kun peli on pelattavissa, kirjoita sen osoite tähän, esim. 'peli/'. Silloin etusivun "Avataan pian" -tekstit vaihtuvat pelin linkeiksi.
const PELI = '';
if (PELI) {
  document.querySelectorAll('[data-peli-tulossa]').forEach((e) => { e.hidden = true; });
  document.querySelectorAll('[data-peli-auki]').forEach((e) => { e.hidden = false; });
  document.querySelectorAll('a[data-peli]').forEach((e) => { e.href = PELI; });
}

// Oikean auton ajopalvelin, esim. 'https://pikkurata.nordhash.fi'. Vaihtaa oppaan "ei ole vielä avattu" -tekstit ajamisen linkeiksi.
const PALVELU = '';

if (PALVELU) {
  document.querySelectorAll('[data-tulossa]').forEach((e) => { e.hidden = true; });
  document.querySelectorAll('[data-auki]').forEach((e) => { e.hidden = false; });
  document.querySelectorAll('a[data-palvelu]').forEach((e) => { e.href = PALVELU; });
}
