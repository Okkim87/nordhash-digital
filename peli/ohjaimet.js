'use strict';
/* OHJAIMET: näppäimistö, kosketus, peliohjaimet, ratit ja RC-lähettimet */
const asetus = Object.assign({ teho: 0, kam: 0, herkkyys: 90, expo: 20, kuollut: 2, gyro: true, aani: true, rata: 0, vastus: 0, kesto: 120, sarja: 0 }, muisti.lue('asetus', {}));
asetus.auto = autoNro(asetus); delete asetus.veto;
if (asetus.auto > 1) asetus.auto = 0; const KERHO = RADAT.findIndex(r => r.id === 'kerho'); asetus.rata = KERHO; asetus.kesto = 120;
const nappaimet = new Set(), syote = { ohj: 0, kaasu: 0, jarru: 0 };
const kosketus = { ohj: 0, kaasu: 0, jarru: 0 };
let ohjainEsto = false, padId = null, viimeNapit = [], laite = matchMedia('(pointer:coarse)').matches ? 'kosketus' : 'nappaimisto';
const nakyy = new Map(); // akselit, jotka ovat jo liikkuneet
function pelilaitteet() {
  let p = []; try { p = [...navigator.getGamepads()].filter(q => q && q.connected); } catch { ohjainEsto = true; }
  return p.concat(hidLaitteet);
}
const sallittu = document.permissionsPolicy ?? document.featurePolicy;
if (!navigator.getGamepads || (sallittu?.allowsFeature && sallittu.features?.().includes('gamepad') && !sallittu.allowsFeature('gamepad'))) ohjainEsto = true;
const onRatti = id => /wheel|racing|driving|\bG(25|27|29|920|923)\b|thrustmaster|fanatec|moza|simagic|T(80|128|150|248|300|500)/i.test(id);
const kanavat = p => [...p.axes, ...p.buttons.map(b => b.value)];
const suhde = (v, lepo, taysi) => Math.abs(taysi - lepo) < .05 ? 0 : rajaa((v - lepo) / (taysi - lepo), 0, 1);
const kuollut = (v, d) => v < d ? 0 : (v - d) / (1 - d);
/** Oletuskartta. Vakio-ohjaimella se on varma, muilla valistunut arvaus kalibrointiin asti. */
function kartta(p) {
  const oma = muisti.lue('kartta.' + p.id, null); if (oma) return oma;
  const n = p.axes.length;
  if (p.mapping === 'standard') return { ov: [0, 0, -1], oo: [0, 0, 1], k: [n + 7, 0, 1], j: [n + 6, 0, 1], tatti: true };
  if (onRatti(p.id)) return { ov: [0, 0, -1], oo: [0, 0, 1], k: [Math.min(2, n - 1), 1, -1], j: [Math.min(5, n - 1), 1, -1], arvaus: true };
  return { ov: [0, 0, -1], oo: [0, 0, 1], k: [1, 0, 1], j: [1, 0, -1], arvaus: true };
}
function luePad(p) {
  const k = kanavat(p), m = kartta(p);
  // Selain näyttää liikkumattoman polkimen arvona 0, vaikka lepoasento olisi 1. Sitä ei tulkita puolikaasuksi.
  const arvo = ([i, lepo, taysi]) => {
    const v = k[i] ?? lepo, avain = p.id + ':' + i;
    if (i < p.axes.length && v !== 0) nakyy.set(avain, 1);
    return i < p.axes.length && Math.abs(lepo) > .5 && !nakyy.has(avain) ? 0 : suhde(v, lepo, taysi);
  };
  let o = arvo(m.oo) - arvo(m.ov);
  const a = kuollut(Math.abs(o), m.tatti ? Math.max(.08, asetus.kuollut / 100) : asetus.kuollut / 100), x = Math.max(asetus.expo / 100, m.tatti ? .45 : 0);
  o = Math.sign(o) * (a * (1 - x) + a * a * a * x);
  return { ohj: o, kaasu: kuollut(arvo(m.k), .04), jarru: kuollut(arvo(m.j), .04) };
}
let nO = 0;
function lueSyote(dt) {
  const padit = pelilaitteet();
  for (const p of padit) { // viimeksi käytetty ohjain on käytössä
    const e = luePad(p); if (Math.abs(e.ohj) > .3 || e.kaasu > .3 || e.jarru > .3 || padit.length === 1 && padId !== p.index) { if (padId !== p.index) { padId = p.index; viimeNapit = []; paivitaOhjain(); } if (Math.abs(e.ohj) > .2 || e.kaasu > .2) laite = 'pad'; }
  }
  const pad = padit.find(p => p.index === padId);
  if (!pad && padId !== null) { padId = null; if (laite === 'pad') laite = 'nappaimisto'; paivitaOhjain(); if (tila === 'ajo') tauko('Ohjain irtosi'); }
  const on = (...k) => k.some(x => nappaimet.has(x)) ? 1 : 0;
  const kO = on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA'), kK = on('ArrowUp', 'KeyW'), kJ = on('ArrowDown', 'KeyS', 'Space');
  nO += rajaa(kO - nO, -dt * (kO ? 5.5 : 9), dt * (kO ? 5.5 : 9));
  let o = nO * .85, k = kK, j = kJ;
  o += kosketus.ohj; k = Math.max(k, kosketus.kaasu); j = Math.max(j, kosketus.jarru);
  if (pad) {
    const e = luePad(pad); o += e.ohj; k = Math.max(k, e.kaasu); j = Math.max(j, e.jarru);
    if (pad.mapping === 'standard' && !kal) { // tarkistusruudussa risti/A hyväksyy
      const n = pad.buttons.map(b => b.pressed), uusi = i => n[i] && viimeNapit.length && !viimeNapit[i];
      if (uusi(3)) nosta(); if (uusi(2)) vaihdaKamera(); if (uusi(9)) tila === 'ajo' ? tauko() : tila === 'tauko' ? jatka() : null; if (uusi(0) && tila !== 'ajo') tarkistus ? hyvaksyTarkistus() : null;
      viimeNapit = n;
    }
  }
  syote.ohj = rajaa(o, -1, 1); syote.kaasu = rajaa(k, 0, 1); syote.jarru = rajaa(j, 0, 1);
  if (kal && pad) kalibroi(pad, dt);
}
/* Kalibrointi: jokainen liike tehdään ääriasentoon ja päästetään takaisin. */
const VAIHEET = [
  ['ov', 'Käännä täysin vasemmalle', 'Käännä ratti tai ohjaus ääriasentoon ja päästä takaisin keskelle.'],
  ['oo', 'Käännä täysin oikealle', 'Käännä ääriasentoon ja päästä takaisin keskelle.'],
  ['k', 'Täysi kaasu', 'Paina kaasu pohjaan ja vapauta.'],
  ['j', 'Täysi jarru', 'Paina jarru pohjaan ja vapauta. RC-lähettimessä työnnä liipaisin eteen.']
];
let kal = null;
function aloitaKalib() { const p = pelilaitteet().find(q => q.index === padId); if (!p) return; kal = { v: 0, m: {}, alku: kanavat(p), koe: null, t: 0, id: p.id }; naytaKalib(); $('kalib').hidden = false; $('kPeru').focus(); }
function naytaKalib() { $('kEdist').value = kal.v; $('kOts').textContent = VAIHEET[kal.v][1]; $('kTeksti').textContent = VAIHEET[kal.v][2]; }
function lopetaKalib() { kal = null; $('kalib').hidden = true; paivitaOhjain(); }
function kalibroi(p, dt) {
  const k = kanavat(p); kal.t += dt;
  if (!kal.lepo) { kal.lepo = k.slice(); kal.aari = k.slice(); return; }
  k.forEach((v, i) => {
    // Poljin, jonka selain vasta nyt huomasi: lepoasento onkin ääripäässä
    if (i < p.axes.length && kal.lepo[i] === 0 && kal.aari[i] === 0 && Math.abs(v) > .9) kal.lepo[i] = kal.aari[i] = Math.sign(v);
    if (Math.abs(v - kal.lepo[i]) > Math.abs(kal.aari[i] - kal.lepo[i])) kal.aari[i] = v;
  });
  let par = -1, pd = .35;
  kal.aari.forEach((v, i) => {
    const d = Math.abs(v - kal.lepo[i]);
    if (kal.v === 1 && i !== kal.m.ov[0]) return; // oikea on samalla akselilla kuin vasen
    if (kal.v === 1 && (v - kal.lepo[i]) * (kal.m.ov[2] - kal.m.ov[1]) > 0) { kal.aari[i] = kal.lepo[i]; return; }
    if (kal.v > 1 && i === kal.m.ov[0]) return;
    if (kal.v === 3 && i === kal.m.k[0] && (v - kal.lepo[i]) * (kal.m.k[2] - kal.m.k[1]) > 0) { kal.aari[i] = kal.lepo[i]; return; }
    if (d > pd) { pd = d; par = i; }
  });
  if (par < 0 || Math.abs(k[par] - kal.lepo[par]) > Math.max(.12, pd * .15)) { kal.t = 0; return; }
  if (kal.t < .25) return;
  kal.m[VAIHEET[kal.v][0]] = [par, kal.lepo[par], kal.aari[par]];
  kal.aari = kal.lepo.slice(); kal.t = 0;
  if (++kal.v === VAIHEET.length) { muisti.kirjoita('kartta.' + kal.id, kal.m); omat.set(kal.id, kal.m); lopetaKalib(); viesti('Ohjain kalibroitu'); if (tarkistus) naytaTarkistus(); } else naytaKalib();
}
const omat = new Map();
{ // Kartta pidetään myös muistissa, jotta kalibrointi toimii ilman selaimen tallennusta eikä levyä lueta joka ruudulla
  const lue = muisti.lue, poista = muisti.poista;
  muisti.lue = (k, o) => { if (!k.startsWith('kartta.')) return lue(k, o); const id = k.slice(7); if (!omat.has(id)) omat.set(id, lue(k, null)); return omat.get(id) ?? o; };
  muisti.poista = k => { if (k.startsWith('kartta.')) omat.delete(k.slice(7)); poista(k); };
}
function paivitaOhjain() {
  const p = pelilaitteet().find(q => q.index === padId);
  $('oEsto').hidden = !ohjainEsto; $('oNapit').hidden = !p;
  if (p) {
    const m = kartta(p), oma = !m.tatti && !m.arvaus; $('bKalib').textContent = oma ? 'Kalibroi uudelleen' : 'Kalibroi ohjain';
    $('oNimi').textContent = p.id.replace(/\s*\(.*$/, '') || 'Peliohjain';
    $('oOhje').textContent = oma ? 'Kalibroitu.' : m.tatti ? 'Valmis ajoon.' : (onRatti(p.id) ? 'Ratti löytyi.' : 'Lähetin tai muu ohjain löytyi.') + ' Kalibroi se ennen ajoa.';
  } else { if (tarkistus && laite === 'pad') laite = 'nappaimisto';
    $('oNimi').textContent = laite === 'kosketus' ? 'Kosketusohjaus' : 'Näppäimistö';
    $('oOhje').textContent = ohjainEsto ? '' : 'Kytke ohjain ja paina jotain sen nappia, niin se löytyy.';
  }
  if (tarkistus && !kal) naytaTarkistus();
}
addEventListener('gamepadconnected', () => paivitaOhjain());
/* Kaikki muut USB-ohjaimet WebHID:llä: laite, joka ei näy peliohjaimena, luetaan suoraan sen omasta raporttikuvauksesta. */
const hidLaitteet = [];
async function etsiHid() {
  let l; try { l = await navigator.hid.requestDevice({ filters: [] }); } catch { l = []; }
  for (const d of l) {
    try { if (!d.opened) await d.open(); } catch { viesti('Laite on toisen ohjelman käytössä'); continue; }
    const kentat = []; // jokaisen raportin kentät bitteinä
    const kay = c => { for (const rap of c.inputReports) { let bitti = 0; for (const i of rap.items) for (let k = 0; k < i.reportCount; k++) { if (!i.isConstant && i.reportSize >= 6 && i.reportSize <= 32) kentat.push({ rap: rap.reportId, bitti, koko: i.reportSize, min: i.logicalMinimum, max: i.logicalMaximum }); bitti += i.reportSize; } } c.children.forEach(kay); };
    d.collections.forEach(kay); if (!kentat.length) { viesti('Laitteessa ei ole ohjausakseleita'); continue; }
    if (hidLaitteet.some(h => h.laite === d)) continue;
    const h = { laite: d, id: (d.productName || 'USB-laite') + ' HID', index: 'hid' + hidLaitteet.length + d.productId, connected: true, mapping: '', axes: kentat.map(() => 0), buttons: [] };
    d.addEventListener('inputreport', e => kentat.forEach((f, i) => {
      if (f.rap !== e.reportId || f.bitti + f.koko > e.data.byteLength * 8) return;
      let v = 0; for (let b = 0; b < f.koko; b++) v += ((e.data.getUint8((f.bitti + b) >> 3) >> ((f.bitti + b) & 7)) & 1) * 2 ** b;
      if (f.min < 0 && v >= 2 ** (f.koko - 1)) v -= 2 ** f.koko;
      const max = f.max > f.min ? f.max : 2 ** f.koko - 1; h.axes[i] = rajaa((v - f.min) / (max - f.min) * 2 - 1, -1, 1);
    }));
    hidLaitteet.push(h); padId = h.index; laite = 'pad'; paivitaOhjain(); viesti('Laite löytyi. Kalibroi se.');
  }
}
if (navigator.hid) navigator.hid.addEventListener('disconnect', e => { const i = hidLaitteet.findIndex(h => h.laite === e.device); if (i >= 0) hidLaitteet.splice(i, 1); });
/* Tarkistusruutu ennen ensimmäistä ajoa: ohjaus, kaasu ja jarru näkyvät, ja ohjaimen voi kalibroida. */
let tarkistus = null; const tarkistettu = new Set();
const laiteAvain = () => laite === 'pad' ? pelilaitteet().find(p => p.index === padId)?.id ?? 'pad' : laite;
function tarkistaOhjain(jatko) { if (tarkistettu.has(laiteAvain())) return jatko(); tarkistus = { jatko }; naytaTarkistus(); }
function naytaTarkistus() {
  const p = pelilaitteet().find(q => q.index === padId), pad = laite === 'pad' && p, m = pad && kartta(p);
  $('tarkistus').hidden = false; $('tLaite').textContent = $('oNimi').textContent;
  $('tOhje').textContent = laite === 'kosketus' ? 'Radalla vasen peukalo ohjaa. Oikea antaa kaasua ylöspäin ja jarruttaa alaspäin. Pysähtynyt auto peruuttaa jarrulla.' : !pad ? 'Nuolet tai WASD. Pysähtynyt auto peruuttaa jarrulla. R nostaa auton radalle. Jos sinulla on ohjain, kytke se nyt ja paina jotain sen nappia.' : m.arvaus ? 'Tätä ohjainta ei ole vielä kalibroitu. Kalibrointi kestää noin 15 sekuntia.' : 'Käännä, kaasuta ja jarruta. Palkkien pitää seurata liikettä.';
  $('tKalib').hidden = !pad; $('tAja').hidden = !!(pad && m.arvaus); (pad && m.arvaus ? $('tKalib') : $('tAja')).focus();
}
function suljeTarkistus() { tarkistus = null; $('tarkistus').hidden = true; }
function hyvaksyTarkistus() { if ($('tAja').hidden) return; const j = tarkistus.jatko; tarkistettu.add(laiteAvain()); suljeTarkistus(); j(); }
const PELINAPIT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' && kal) return lopetaKalib(); if (e.code === 'Escape' && tarkistus) return suljeTarkistus();
  if (tila !== 'ajo') { if (e.code === 'Escape' && tila === 'tauko') jatka(); return; }
  if (PELINAPIT.includes(e.code)) { nappaimet.add(e.code); laite = 'nappaimisto'; e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyR') nosta(); if (e.code === 'KeyC') vaihdaKamera(); if (e.code === 'Escape' || e.code === 'KeyP') tauko();
});
addEventListener('keyup', e => nappaimet.delete(e.code));
addEventListener('blur', () => nappaimet.clear());
function tatti(el, fn) {
  let id = null, x0, y0;
  const loppu = e => { if (e.pointerId !== id) return; id = null; fn(0, 0, el); };
  el.addEventListener('pointerdown', e => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; el.setPointerCapture(id); laite = 'kosketus'; e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) fn(rajaa((e.clientX - x0) / 62, -1, 1), rajaa((e.clientY - y0) / 62, -1, 1), el); });
  el.addEventListener('pointerup', loppu); el.addEventListener('pointercancel', loppu);
}
tatti($('tOhj'), (x, y, el) => { kosketus.ohj = Math.sign(x) * Math.abs(x) ** 1.4; el.style.setProperty('--x', x * 62 + 'px'); });
tatti($('tKaasu'), (x, y, el) => { kosketus.kaasu = Math.max(0, -y); kosketus.jarru = Math.max(0, y); el.style.setProperty('--y', y * 62 + 'px'); });
addEventListener('touchstart', () => { $('kosketus').hidden = false; }, { passive: true });
$('kosketus').hidden = laite !== 'kosketus';

