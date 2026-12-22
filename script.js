// Kun ajopalvelin on julkisessa osoitteessa, kirjoita osoite tähän, esim. 'https://pikkurata.nordhash.fi'.
// Silloin sivun "Avataan pian" -tekstit vaihtuvat ajamisen ja ostamisen linkeiksi.
const PALVELU = '';

if (PALVELU) {
  document.querySelectorAll('[data-tulossa]').forEach((e) => { e.hidden = true; });
  document.querySelectorAll('[data-auki]').forEach((e) => { e.hidden = false; });
  document.querySelectorAll('a[data-palvelu]').forEach((e) => { e.href = PALVELU; });
}

// Auto ei kierrä kuvassa, jos käyttäjä on vähentänyt liikettä.
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.track').forEach((e) => e.pauseAnimations());
}
