'use strict';
/* Katselusivulla ei ajeta, joten ohjaimista tarvitaan vain asetukset ja näppäimet. */
const asetus = Object.assign({ teho: 0, veto: 4, kam: 0, herkkyys: 100, gyro: true, aani: true, rata: 0, kesto: 120 }, muisti.lue('asetus', {}));
if (!RADAT[asetus.rata]) asetus.rata = 0;
const syote = { ohj: 0, kaasu: 0, jarru: 0 }, laite = 'katselu', nappaimet = new Set();
function lueSyote() {}
function paivitaOhjain() {}
addEventListener('keydown', e => {
  if (e.target.closest?.('input[type=text]') || tila !== 'ajo') return;
  if (e.code === 'KeyC') vaihdaKamera(); if (e.code === 'Escape') netti.poistu();
});
