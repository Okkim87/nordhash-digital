// Kun peli on pelattavissa, kirjoita sen osoite tähän, esim. 'peli/'. Silloin etusivun "Avataan pian" -tekstit vaihtuvat pelin linkeiksi.
const PELI = '';
if (PELI) {
  document.querySelectorAll('[data-peli-tulossa]').forEach((e) => { e.hidden = true; });
  document.querySelectorAll('[data-peli-auki]').forEach((e) => { e.hidden = false; });
  document.querySelectorAll('a[data-peli]').forEach((e) => { e.href = PELI; });
}
