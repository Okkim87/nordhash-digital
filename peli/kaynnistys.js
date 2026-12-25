'use strict';
asetaLaatu(muisti.lue('laatu', 'auto')); lataaParas(); naytaAsetukset(); paivitaOhjain(); piirraPohja(); avaaLehti('aja'); koko();
// Testien käyttöön
window.pikkurata = { auto, asetus, syote, R, S, K, paivita, minaOsa, get tila() { return tila; }, get muoto() { return muoto; }, get kisa() { return kisa; }, get kierros() { return kierros; }, get paras() { return paras; }, get kalibrointi() { return kal; } };
if (!window.PYSAYTA) requestAnimationFrame(ruutu);
