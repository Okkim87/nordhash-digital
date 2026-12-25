'use strict';
asetaLaatu(muisti.lue('laatu', 'auto')); lataaParas(); naytaAsetukset(); paivitaOhjain(); piirraPohja(); avaaLehti('aja'); koko(); netti.kaynnista();
// Testien käyttöön
window.pikkurata = { auto, asetus, syote, demo, R, S, K, paivita, minaOsa, netti, get tila() { return tila; }, get muoto() { return muoto; }, get kisa() { return kisa; }, get kierros() { return kierros; }, get paras() { return paras; }, get kalibrointi() { return kal; } };
if (!window.PYSAYTA) requestAnimationFrame(ruutu);
