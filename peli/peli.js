'use strict';
/* Pelin kulku: harjoitus, alkuerä, kisa, varikko, nettipeli ja käyttöliittymä. */
const kelloksi = t => t == null ? '–' : t >= 60 ? Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0') : t.toFixed(2);
const euro = n => Math.round(n) + ' €';
/** Rakentaa elementin: el('button', {class: 'x', onclick: f}, 'teksti', lapsi…). Teksti menee aina textContentina. */
function el(nimi, o = {}, ...lapset) { const e = document.createElement(nimi); for (const [k, v] of Object.entries(o)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v); e.append(...lapset.filter(l => l != null)); return e; }

/* Demo: vakioauto, ei varikkoa */
const pelaajanAuto = () => ({ ...VAKIOAUTO, teho: asetus.teho, herkkyys: asetus.herkkyys, gyro: asetus.gyro });
/* Demoaika kuluu vain ajaessa: ei valikossa, tauolla, huoneessa odottaessa eikä katsellessa. Kesken oleva nettikisa ajetaan loppuun. */
const demo = (() => {
  const AIKA = 300; let kaytetty = Math.max(0, +muisti.lue('demoaika', 0) || 0), talletettu = kaytetty;
  const jaljella = () => Math.max(0, AIKA - kaytetty), loppu = () => jaljella() <= 0, teksti = () => { const s = Math.ceil(jaljella()); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const talleta = () => { talletettu = kaytetty; muisti.kirjoita('demoaika', Math.round(kaytetty * 10) / 10); };
  function nayta() {
    const l = loppu(); $('demoAlku').hidden = l; $('demoLoppu').hidden = !l; $('demoAika').textContent = teksti(); for (const e of document.querySelectorAll('[data-ennen]')) if (l) e.hidden = true;
    $('valilehdet').querySelector('[data-avaa=netti]').hidden = l; $('bHuoneeseen').hidden = l; if (l) $('palautelaatikko').open = true;
  }
  function kulu(dt) {
    if (tila !== 'ajo' || muoto === 'katso' || kisa && (kisa.aika < 0 || minaOsa.maalissa)) return;
    const ennen = jaljella(); kaytetty += dt; $('demoHud').textContent = loppu() ? 'Aja kisa loppuun' : 'Demoa ' + teksti();
    if (ennen > 60 && jaljella() <= 60) viesti('Demoaikaa on minuutti jäljellä', 2.5); if (kaytetty - talletettu > 3 || loppu() && ennen > 0) talleta();
    if (loppu() && !kisa) { talleta(); setTimeout(() => { if (tila === 'ajo' && !kisa) { valikkoon('aja'); piippaa(880, .5); } }, 0); }
  }
  addEventListener('pagehide', talleta); return { loppu, jaljella, nayta, kulu };
})();

/* ------------------------------------------------------------------ ÄÄNI
   Moottori ja ajoääni ovat silmukoita oikean RC-auton kenttä-äänityksestä (aanet.js). Kolme kierroslukua ristihäivytetään. */
const MOOTTORIT = [['matala', 400], ['keski', 515], ['korkea', 610]];
let ani = null;
function aloitaAani() {
  if (ani || !asetus.aani) { ani?.c.resume(); return; }
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)(), kok = c.createGain(); kok.gain.value = 0; const raj = c.createDynamicsCompressor(); kok.connect(raj); raj.connect(c.destination);
    ani = { c, kok, pusk: {}, aanet: [], b: null };
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ani.b = b;
    const raksu = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate), r = raksu.getChannelData(0); for (let n = 0; n < 420; n++) { const a = Math.random() * r.length | 0, v = Math.random() ** 3, t = 40 + Math.random() * 160; for (let i = 0; i < t * 5 && a + i < r.length; i++) r[a + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / t); }
    Promise.all(Object.entries(AANET).map(async ([k, v]) => { const u = Uint8Array.from(atob(v), x => x.charCodeAt(0)); ani.pusk[k] = await c.decodeAudioData(u.buffer); })).then(() => {
      const soi = (pusk, kohde, kerroin = 1, alku = 0) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = pusk; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(kohde); s.start(0, alku); return { s, g, kerroin }; };
      const kone = () => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 5000; g.gain.value = 0; f.connect(g); g.connect(kok); return { f, g, osat: MOOTTORIT.map(([k, hz]) => ({ hz, l: [soi(ani.pusk[k], f), soi(ani.pusk[k], f, 1.004, ani.pusk[k].duration * .45)] })) }; };
      ani.koneet = [kone(), kone(), kone()];
      const rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.connect(kok); ani.rf = rf; ani.rengas = [soi(ani.pusk.rengas, rf), soi(ani.pusk.rengas, rf, .83, .5)];
      const sf = c.createBiquadFilter(); sf.type = 'bandpass'; sf.Q.value = .5; sf.connect(kok); ani.sf = sf; ani.raksu = soi(raksu, sf);
    }).catch(() => { ani.koneet = null; });
  } catch { ani = null; }
}
/** hz = moottorin sävel, taso = äänenvoimakkuus. Lähimmät kaksi silmukkaa soivat yhdessä. */
function soitaKone(k, hz, taso, kirkkaus, t) {
  k.g.gain.setTargetAtTime(taso, t, .035); k.f.frequency.setTargetAtTime(kirkkaus, t, .05);
  k.osat.forEach((o, i) => { const v = k.osat[i - 1]?.hz ?? 0, s = k.osat[i + 1]?.hz ?? 9999; const w = hz <= o.hz ? (i ? rajaa((hz - v) / (o.hz - v), 0, 1) : 1) : (i < 2 ? rajaa((s - hz) / (s - o.hz), 0, 1) : 1); for (const l of o.l) { l.g.gain.setTargetAtTime(Math.sqrt(w) * .5, t, .03); l.s.playbackRate.setTargetAtTime(hz / o.hz * l.kerroin, t, .025); } });
}
const kierrosaani = (v, kaasu, teho) => 95 + v / LUOKAT[teho].huippu / auto.M.huippu * (440 + teho * 95) + kaasu * 45;
function aaniRuutu() {
  if (!ani) return; const t = ani.c.currentTime, aanessa = tila === 'ajo' && asetus.aani; ani.kok.gain.setTargetAtTime(aanessa ? .75 : 0, t, .05); if (!ani.koneet) return;
  const oma = seurattava(), a = oma.auto, k = oma === minaOsa ? syote.kaasu : a.kaasu ?? .5, T = LUOKAT[asetus.teho], p = Math.abs(a.ilmassa ? Math.max(a.v, k * T.huippu * auto.M.huippu) : a.v) + a.sutii * 4;
  soitaKone(ani.koneet[0], kierrosaani(p, k, asetus.teho), p < .25 && k < .03 ? 0 : .22 + Math.min(.35, p * .035) + k * .22, 1500 + p * 380 + k * 2200, t); // sähkömoottori on hiljaa, kun auto seisoo
  const muut = kisa ? kisa.autot.filter(o => o !== oma).map(o => ({ a: o.auto, d: K.position.distanceTo(o.malli.kaikki.position) })).sort((x, y) => x.d - y.d) : [];
  for (const i of [0, 1]) { const m = muut[i], kone = ani.koneet[i + 1]; if (!m) { kone.g.gain.setTargetAtTime(0, t, .1); continue; } const nop = (m.ed ?? 0), v = Math.abs(m.a.v); soitaKone(kone, kierrosaani(v, .5, asetus.teho), v < .3 ? 0 : .5 / (1 + m.d * m.d * .35), 7000 / (1 + m.d * .3) + nop, t); }
  const maassa = a.ilmassa ? 0 : 1, pinta = RATATIETO.pinta; ani.rf.frequency.setTargetAtTime({ matto: 2600, asfaltti: 3400, sora: 7000, savi: 3800, nurmi: 3000 }[pinta] ?? 1500, t, .1);
  for (const r of ani.rengas) { r.g.gain.setTargetAtTime(maassa * (Math.min(.16, p * .014) + a.luisto * .2) * (pinta === 'sora' ? 1.5 : 1), t, .04); r.s.playbackRate.setTargetAtTime((.7 + p * .05) * r.kerroin, t, .05); }
  ani.sf.frequency.setTargetAtTime(pinta === 'sora' ? 3200 : 1300, t, .1); ani.raksu.g.gain.setTargetAtTime(({ matto: 0, asfaltti: 0, savi: .4, nurmi: .3 }[pinta] ?? 1) * maassa * Math.min(.9, p * .08 + a.sutii * .5 + a.luisto * .4), t, .05); ani.raksu.s.playbackRate.setTargetAtTime(.6 + p * .09, t, .05);
}
function kolahdus(v) { if (!ani?.b || !asetus.aani || tila !== 'ajo') return; const s = ani.c.createBufferSource(), f = ani.c.createBiquadFilter(), g = ani.c.createGain(), t = ani.c.currentTime; s.buffer = ani.b; f.type = 'lowpass'; f.frequency.value = RATATIETO.pinta === 'lumi' ? 300 : 650; g.gain.setValueAtTime(Math.min(1, v) * 1.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); s.connect(f); f.connect(g); g.connect(ani.kok); s.start(t, Math.random() * .5, .18); }
function piippaa(hz, kesto = .16) { if (!ani || !asetus.aani) return; const o = ani.c.createOscillator(), g = ani.c.createGain(), t = ani.c.currentTime; o.frequency.value = hz; g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + kesto); o.connect(g); g.connect(ani.kok); o.start(t); o.stop(t + kesto); }

/* ------------------------------------------------------------------ PELI */
let tila = 'valikko', muoto = 'harjoitus', kisa = null, matka = 0, kierros = 0, kAika = 0, edellinen = null, paras = null, haamu = null, nauhoite = [], nAika = 0, haamuI = 0, viestiT = 0, jumi = 0, nostoT = 0, aset = VAKIOAUTO;
asetaRata(asetus.rata); rakennaMaailma(asetus.rata);
// Kylttien fontti voi latautua vasta radan rakentamisen jälkeen: silloin kyltit piirretään uudelleen
{ const f = '800 40px "Saira Condensed"'; if (!document.fonts.check(f)) document.fonts.load(f).then(() => { if (document.fonts.check(f)) rakennaMaailma(asetus.rata); }, () => {}); }
const auto = new Auto(-30, 0, AUTOT[asetus.auto]); let malli = teeAuto(false, undefined, undefined, true, auto.M), haamuMalli = teeAuto(true, undefined, undefined, false, auto.M); haamuMalli.kaikki.visible = false;
const minaOsa = { nimi: 'Sinä', auto, malli, pelaaja: true, vari: '#ef7a1a', matka: 0, taydet: -1 };
const seurattava = () => muoto === 'katso' && kisa ? kisa.autot[katsottava % Math.max(1, kisa.autot.length)] ?? minaOsa : minaOsa;
let katsottava = 0;
const avain = () => `aika3.${RATATIETO.id}.${asetus.teho}.${AUTOT[asetus.auto].tunnus}`, muistissa = new Map();
function lataaParas() { const d = muistissa.get(avain()) ?? muisti.lue(avain(), null); paras = d?.aika ?? null; haamu = d?.haamu ?? null; $('omaParas').textContent = paras == null ? 'Ei vielä aikaa tällä radalla' : 'Oma ennätys ' + kelloksi(paras); }
function viesti(t, s = 1.8) { $('viesti').textContent = t; $('viesti').style.opacity = 1; viestiT = s; }
function vaihdaRata(i) { poistaKisa(); asetus.rata = i; tallenna(); rakennaMaailma(i); piirraPohja(); auto.nollaa(-30); lataaParas(); K.userData.hyppy = true; }
/** Vaihtaa auton ja tarvittaessa radan. Jos rata ei sovi autolle, valitaan ensimmäinen sopiva. */
function vaihdaAuto(i, rata = asetus.rata) {
  if (!RADAT[rata] || !sopii(AUTOT[i], RADAT[rata])) rata = radatAutolle(i)[0];
  if (asetus.auto !== i || auto.M !== AUTOT[i]) {
    poistaKisa(); asetus.auto = i; auto.M = AUTOT[i]; malli.poista(); haamuMalli.poista(); malli = teeAuto(false, undefined, undefined, true, auto.M); haamuMalli = teeAuto(true, undefined, undefined, false, auto.M); haamuMalli.kaikki.visible = false; minaOsa.malli = malli; tallenna();
    if (asetus.rata === rata) { auto.nollaa(-30); lataaParas(); K.userData.hyppy = true; }
  }
  if (asetus.rata !== rata) vaihdaRata(rata);
}
function nosta() { if (tila !== 'ajo' || nostoT > 0 || kisa && (kisa.aika < 0 || minaOsa.maalissa) || muoto === 'katso') return; if (kisa) { nostoT = 3; viesti('Radallenostaja tulossa', 2.6); } else { auto.nollaa(auto.i); malli.jalki = null; } }
function nayta(ajossa) { $('valikko').hidden = ajossa; $('hud').hidden = !ajossa; $('bLopeta').hidden = $('bJatka').hidden = tila !== 'tauko'; $('valilehdet').hidden = tila === 'tauko'; $('valikko').classList.toggle('tauolla', tila === 'tauko'); koko(); }
function aloitaAjo() { tila = 'ajo'; nayta(true); aloitaAani(); document.activeElement?.blur(); }
function jatka() { if (tila === 'tauko' && !kal && !tarkistus) aloitaAjo(); }
function tauko(t) { if (tila !== 'ajo') return; if (muoto === 'netti' || muoto === 'katso') { if (t) viesti(t); return; } tila = 'tauko'; nappaimet.clear(); viestiT = 0; $('viesti').style.opacity = 0; nayta(false); paivitaOhjain(); if (t) viesti(t); }
function valikkoon(lehti) { tila = 'valikko'; muoto = 'harjoitus'; poistaKisa(); nostoT = 0; viestiT = 0; $('viesti').style.opacity = 0; auto.nollaa(-30); haamuMalli.kaikki.visible = false; avaaLehti(lehti ?? 'aja'); nayta(false); lataaParas(); }
function harjoittele() { poistaKisa(); muoto = 'harjoitus'; auto.nollaa(-30); matka = -30 * DS; nollaaKierrokset(); aset = pelaajanAuto(false); aloitaAjo(); viesti('Aika lähtee maaliviivalta'); }
function nollaaKierrokset() { kierros = 0; kAika = 0; edellinen = null; nauhoite = []; haamuI = 0; jumi = 0; nostoT = 0; malli.jalki = null; lataaParas(); }
const KAMERAT = ['Kamera auton takana', 'Kamera kuskin lavalla', 'Kamera auton kyydissä'];
function vaihdaKamera() { asetus.kam = (asetus.kam + 1) % 3; tallenna(); naytaAsetukset(); K.userData.hyppy = true; if (tila === 'ajo') viesti(KAMERAT[asetus.kam], 1); }

function ruutuun(o, k) { const i = -Math.round((.9 + k * .75) / DS), si = (k % 2 ? .45 : -.45) * PUOLI / 1.2; o.auto.nollaa(i, si); Object.assign(o, { ruutu: k, matka: i * DS, taydet: -1, maalissa: false, tulosAika: 0, sakko: 0, sivu: si, kaista: si, nosto: 0, jumi: 0, parasK: null, kAlku: 0 }); o.malli.jalki = null; }
function poistaKisa() { if (!kisa) return; for (const o of kisa.autot) if (o !== minaOsa) o.malli.poista(); kisa = null; }
const tulosjarjestys = l => [...l].sort((a, b) => b.taydet - b.sakko - (a.taydet - a.sakko) || (a.maalissa && b.maalissa ? a.tulosAika - b.tulosAika : b.matka - a.matka));
function kisaAskel(dt) {
  kisa.aika += dt; const ajossa = kisa.aika >= 0;
  for (const o of kisa.autot) {
    if (o.eta) { netti.askel(o, dt); continue; } const a = o.auto; let e;
    if (o === minaOsa) {
      e = o.maalissa ? { ...automaatti(a, .5), kaasu: a.v > 2 ? 0 : .2 } : syote;
      if (!ajossa && !o.vilppi && o.matka > -(.9 + o.ruutu * .75) + .12) { o.vilppi = true; o.sakko = 1; viesti('Vilppilähtö: −1 kierros', 2.5); piippaa(220, .5); }
      if (nostoT > 0) { e = { ohj: 0, kaasu: 0, jarru: 0 }; a.v = a.u = a.r = 0; if ((nostoT -= dt) <= 0) a.nollaa(a.i); }
      aset.eiPeruutusta = !ajossa; a.askel(dt, e.ohj, e.kaasu, e.jarru, aset);
    }
    o.matka += a.eteni; const t = Math.floor(o.matka / PITUUS);
    if (t > o.taydet && !o.maalissa) {
      o.taydet = t; if (t > 0) { const ka = kisa.aika - o.kAlku; if (o.parasK == null || ka < o.parasK) o.parasK = ka; if (o === minaOsa) { edellinen = ka; if (kisa.aika < kisa.kesto) viesti(kelloksi(ka), 1.2); } } o.kAlku = kisa.aika;
      if (kisa.aika >= kisa.kesto && t > 0) { o.maalissa = true; o.tulosAika = kisa.aika; if (o === minaOsa) maaliin(); }
    }
  }
  if (muoto === 'netti') netti.tormaa();
}
function maaliin() { viesti('Maalissa!', 2.5); piippaa(880, .5); netti.laheta({ t: 'maali', kierrokset: minaOsa.taydet - minaOsa.sakko, aika: Math.round(minaOsa.tulosAika * 100) / 100, paras: minaOsa.parasK }); }
function naytaTulos(l, otsikko, lisa) { $('tulosOts').textContent = otsikko; $('tulosLisa').textContent = lisa ?? ''; $('tulosTaulu').replaceChildren(...l.map((o, i) => el('tr', { class: o.mina ? 'mina' : '' }, el('td', {}, i + 1 + '.'), el('td', {}, o.nimi), el('td', {}, o.kierrokset + ' krs'), el('td', {}, o.aika == null ? '–' : kelloksi(o.aika)), el('td', {}, kelloksi(o.paras))))); }

function kierrosValmis() {
  const t = kAika; edellinen = t; const enn = paras;
  if (paras == null || t < paras) { paras = t; haamu = nauhoite; const d = { aika: t, haamu }; muistissa.set(avain(), d); muisti.kirjoita(avain(), d); viesti(enn == null ? `Ensimmäinen aika ${kelloksi(t)}` : `Uusi ennätys ${kelloksi(t)}`, 2.4); } else viesti(kelloksi(t), 1.6);
}
const pyorista = v => Math.round(v * 1000) / 1000;
function fysiikka(dt) {
  if (tila !== 'valikko' && kisa) return kisaAskel(dt);
  const a = auto, demo = tila === 'valikko', e = demo ? varikolla() ? { ohj: 0, kaasu: 0, jarru: 1 } : automaatti(a, .8) : syote;
  a.askel(dt, e.ohj, e.kaasu, e.jarru, demo ? VAKIOAUTO : aset); if (demo) return;
  matka += a.eteni; if (kierros) kAika += dt;
  if (matka >= kierros * PITUUS) { if (kierros) kierrosValmis(); kierros++; kAika = 0; nAika = 0; nauhoite = []; haamuI = 0; }
  // Haamun näytteet 20 kertaa sekunnissa: aika, x, y, z, suunta, nokka, matka
  if (kierros && kAika >= nAika) { nAika += .05; if (nauhoite.length < 2400) nauhoite.push([kAika, a.x, a.y, a.z, a.psi, a.nokka, matka - (kierros - 1) * PITUUS].map(pyorista)); }
}
function paivitaHaamu() {
  const n = tila !== 'valikko' && !kisa && kierros > 0 && haamu && haamu.length > 2 && kAika < haamu[haamu.length - 1][0];
  haamuMalli.kaikki.visible = !!n; if (!n) return;
  while (haamuI < haamu.length - 2 && haamu[haamuI + 1][0] <= kAika) haamuI++;
  const p = haamu[haamuI], q = haamu[haamuI + 1], f = rajaa((kAika - p[0]) / (q[0] - p[0]), 0, 1), m = haamuMalli.kaikki;
  m.position.set(lerp(p[1], q[1], f), lerp(p[2], q[2], f) + .004, lerp(p[3], q[3], f)); m.rotation.set(0, -(p[4] + kulma(q[4] - p[4]) * f), lerp(p[5], q[5], f));
  if (asetus.kam !== 1 && Math.hypot(m.position.x - auto.x, m.position.z - auto.z) < .35) m.visible = false; // ei peitä omaa autoa
}
function haamunAika(s) { let a = 0, b = haamu.length - 1; if (s <= haamu[0][6] || s >= haamu[b][6]) return null; while (b - a > 1) { const m = a + b >> 1; haamu[m][6] <= s ? a = m : b = m; } const p = haamu[a], q = haamu[b]; return lerp(p[0], q[0], (s - p[6]) / Math.max(1e-6, q[6] - p[6])); }

/* Kamera */
const kohta = new THREE.Vector3(), kat = new THREE.Vector3(), tp = new THREE.Vector3(), tk = new THREE.Vector3(); let kSuunta = 0, tarina = 0, valikkoK = 0;
const varikolla = () => $('valikko').dataset.lehti === 'varikko';
function kamera(dt) {
  const o = seurattava(), a = o.auto, hyp = K.userData.hyppy; K.userData.hyppy = false; let fov = 58;
  const pysty = K.aspect < 1 ? 1.25 : 1; tarina = Math.max(0, tarina - dt * 4);
  const moodi = tila === 'valikko' ? 3 : asetus.kam; malli.kori.visible = moodi !== 2 || o !== minaOsa; if (o !== minaOsa) o.malli.kori.visible = moodi !== 2;
  const suunta = a.v > .6 ? a.psi + rajaa(Math.atan2(a.u, a.v), -.5, .5) * .5 : a.psi;
  kSuunta = hyp ? a.psi : kSuunta + kulma(suunta - kSuunta) * (1 - Math.exp(-dt * 7));
  const c = Math.cos(kSuunta), s = Math.sin(kSuunta), kk = a.M.kuva; let kiire = 14;
  if (moodi === 0) { tp.set(a.x - c * .98 * pysty * kk, a.y * .8 + .43 * pysty * kk, a.z - s * .98 * pysty * kk); tk.set(a.x + c * .55, a.y * .8 + .08, a.z + s * .55); fov = 58 + Math.abs(a.v) * .9; kiire = 22; }
  else if (moodi === 1) { tp.set(0, 3.3, LAVAZ - .95); tk.set(a.x, a.y, a.z - .2); fov = rajaa(2 * Math.atan(2.6 * pysty / tp.distanceTo(tk)) * 57.3, 14, 62); kiire = 9; }
  else if (moodi === 2) { const cc = Math.cos(a.psi), ss = Math.sin(a.psi); tp.set(a.x + cc * .06, a.y + (a.M.tyyppi === 'rata' ? .105 : .135 * kk), a.z + ss * .06); tk.set(tp.x + cc, tp.y - .1 + Math.tan(rajaa(a.nokka, -.8, .8)), tp.z + ss); fov = 82; kiire = 0; }
  else { valikkoK += dt * .22; const r = (varikolla() ? .72 : 1.05) * kk; tp.set(a.x + Math.cos(valikkoK) * r, a.y + (varikolla() ? .3 : .38), a.z + Math.sin(valikkoK) * r); tk.set(a.x, a.y + .05, a.z); fov = 46 * pysty; kiire = 0; }
  const f = hyp || !kiire ? 1 : 1 - Math.exp(-dt * kiire);
  if (moodi === 1) { K.position.copy(tp); kohta.lerp(tk, f); } else { K.position.lerp(tp, f); kohta.lerp(tk, hyp || !kiire ? 1 : 1 - Math.exp(-dt * 26)); }
  kat.copy(kohta); if (tarina && moodi !== 1) kat.y += Math.sin(performance.now() * .07) * tarina * .025;
  K.fov = hyp ? fov : lerp(K.fov, fov, Math.min(1, dt * 5)); K.lookAt(kat); K.updateProjectionMatrix();
  aur.target.position.set(a.x, 0, a.z); aur.position.set(a.x, 0, a.z).add(AURINKO);
}
/* Kartta */
const kc = $('kartta'), kg = kc.getContext('2d'), pohja = document.createElement('canvas'); kc.width = pohja.width = 340; kc.height = pohja.height = 216;
let kx, kz;
function piirraPohja() {
  const X = RATA.map(p => p[0]), Z = RATA.map(p => p[1]), x0 = (Math.min(...X) + Math.max(...X)) / 2, z0 = (Math.min(...Z) + Math.max(...Z)) / 2, m = Math.min(300 / (Math.max(...X) - Math.min(...X)), 178 / (Math.max(...Z) - Math.min(...Z)));
  kx = x => 170 + (x - x0) * m; kz = z => 108 + (z - z0) * m; const g = pohja.getContext('2d'); g.clearRect(0, 0, 340, 216);
  for (const [v, w] of [['#1d1714', 24], ['#fffaf2', 14]]) { g.strokeStyle = v; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); RATA.forEach((p, i) => i ? g.lineTo(kx(p[0]), kz(p[1])) : g.moveTo(kx(p[0]), kz(p[1]))); g.closePath(); g.stroke(); }
  g.save(); g.translate(kx(RATA[0][0]), kz(RATA[0][1])); g.rotate(Math.atan2(TAN[0][1], TAN[0][0])); g.fillStyle = '#c8321f'; g.fillRect(-2, -8, 5, 16); g.restore();
}
function rivi(n, a, b) { $('h' + n + 'a').textContent = a; $('h' + n + 'b').textContent = b; }
function hud() {
  const s = seurattava(), eroEl = $('ero'); $('kmh').textContent = Math.round(Math.abs(s.auto.v) * 3.6); eroEl.className = ''; eroEl.textContent = '';
  if (kisa) {
    const j = tulosjarjestys(kisa.autot), jaljella = kisa.kesto - kisa.aika; $('aika').textContent = kisa.aika < 0 ? kelloksi(kisa.kesto).slice(0, -3) : jaljella > 0 ? kelloksi(jaljella).slice(0, -1) : 'Viimeinen';
    rivi(1, 'Sija', `${j.indexOf(s) + 1} / ${kisa.autot.length}`); rivi(2, 'Kierros', Math.max(0, s.taydet) + (s.sakko ? ` (−${s.sakko})` : '')); rivi(3, 'Edellinen', kelloksi(s === minaOsa ? edellinen : s.parasK));
    $('jarjestys').replaceChildren(...j.slice(0, 8).map(o => el('li', { class: o === s ? 'mina' : '' }, el('i', { style: `background:${/^#[0-9a-f]{6}$/i.test(o.vari) ? o.vari : '#888'}` }), o.nimi)));
  } else {
    $('aika').textContent = kierros ? kelloksi(kAika) : '0.00'; rivi(1, 'Kierros', kierros || '–'); rivi(2, 'Edellinen', kelloksi(edellinen)); rivi(3, 'Paras', kelloksi(paras)); $('jarjestys').replaceChildren();
    let e = null; if (kierros && haamu) { const t = haamunAika(matka - (kierros - 1) * PITUUS); if (t != null) e = kAika - t; } if (e != null) { eroEl.textContent = (e < 0 ? '−' : '+') + Math.abs(e).toFixed(2); eroEl.className = e < 0 ? 'hyva' : 'huono'; }
  }
  kg.clearRect(0, 0, 340, 216); kg.drawImage(pohja, 0, 0);
  const piste = (x, z, v, r) => { kg.fillStyle = v; kg.strokeStyle = '#1d1714'; kg.lineWidth = 2; kg.beginPath(); kg.arc(kx(x), kz(z), r, 0, 7); kg.fill(); kg.stroke(); };
  if (kisa) for (const o of kisa.autot) if (o !== s) piste(o.auto.x, o.auto.z, o.vari, 8); if (haamuMalli.kaikki.visible) piste(haamuMalli.kaikki.position.x, haamuMalli.kaikki.position.z, '#2f7fd0', 8); piste(s.auto.x, s.auto.z, s.vari, 11);
}
function mittarit() { const v = (id, a, l) => { for (const e of document.querySelectorAll('.' + id)) { e.style.setProperty('--a', a + '%'); e.style.setProperty('--l', l + '%'); } }, o = syote.ohj; v('mO', o < 0 ? 50 + o * 50 : 50, Math.max(1.5, Math.abs(o) * 50)); v('mK', 0, syote.kaasu * 100); v('mJ', 0, syote.jarru * 100); }
function valot() { // kolme punaista, sitten vihreä
  const v = $('valot'); if (!kisa || kisa.aika > 1.2 || tila !== 'ajo') { v.hidden = true; return; } v.hidden = false;
  const n = kisa.aika >= 0 ? 4 : kisa.aika > -1.2 ? 3 : kisa.aika > -2.2 ? 2 : kisa.aika > -3.2 ? 1 : 0; if (n !== kisa.valo) { kisa.valo = n; if (n) piippaa(n === 4 ? 1100 : 550, n === 4 ? .5 : .16); } [...v.children].forEach((e, i) => { e.className = n === 4 ? 'vihrea' : i < n ? 'puna' : ''; });
}

/* Silmukka */
const huippu = () => Math.min(devicePixelRatio || 1, LAATU.tarkka ? 2 : 1.5);
let tarkkuus = huippu(), leveys = 0, korkeus = 0, hidasta = 0, ruutuja = 0, kello = 0;
function koko() { // Valikon ollessa auki kuva piirretään vain sen viereen tai yläpuolelle
  const auki = !$('valikko').hidden, w = innerWidth, h = innerHeight, pysty = w <= 600 && h > w, k = $('kuva').style;
  leveys = auki && !pysty ? Math.max(1, w - 420) : w; korkeus = auki && pysty ? Math.ceil(h * .34) : h;
  k.left = auki && !pysty ? Math.min(420, w) + 'px' : '0'; k.width = leveys + 'px'; k.height = korkeus + 'px';
  R.setPixelRatio(tarkkuus); R.setSize(leveys, korkeus, false); K.aspect = leveys / Math.max(1, korkeus); K.userData.hyppy = true;
}
addEventListener('resize', koko);
let ed = 0, vara = 0; const ASKEL = 1 / 240;
function paivita(dt) {
  kello += dt; lueSyote(dt); netti.paivita(dt); demo.kulu(dt);
  if (tila !== 'tauko') { vara += dt; while (vara >= ASKEL) { fysiikka(ASKEL); vara -= ASKEL; } }
  if (auto.osuma > 0) {
    kolahdus(auto.osuma); tarina = Math.max(tarina, Math.min(1, auto.osuma)); if (tila === 'ajo' && laite === 'pad') pelilaitteet().find(p => p.index === padId)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 120, strongMagnitude: Math.min(1, auto.osuma), weakMagnitude: Math.min(1, auto.osuma) * .6 })?.catch?.(() => {});
    auto.osuma = 0;
  }
  if (auto.isku > .2) { kolahdus(auto.isku * .7); }
  const md = Math.min(dt, .02); asetaAuto(malli, auto, md); malli.kaikki.visible = muoto !== 'katso';
  if (tila !== 'tauko') { if (muoto !== 'katso') { pollyta(auto, dt); jaljet.piirra(malli, auto); } if (kisa) for (const o of kisa.autot) if (o !== minaOsa) { asetaAuto(o.malli, o.auto, md); pollyta(o.auto, dt * .5); jaljet.piirra(o.malli, o.auto); o.auto.osuma = 0; } hiukkaset.paivita(dt); if (hiutaleet.visible) hiutaleet.userData.sada(dt, kello); }
  paivitaHaamu(); kamera(dt); aaniRuutu(); valot();
  // Vihje, kun auto on jäänyt kiinni reunaan
  jumi = tila === 'ajo' && nostoT <= 0 && !(kisa && kisa.aika < 0) && syote.kaasu > .3 && Math.abs(auto.v) < .15 ? jumi + dt : 0;
  if (jumi > 1.5) { viesti(laite === 'nappaimisto' ? 'Paina R, niin auto nostetaan radalle' : laite === 'kosketus' ? 'Paina Nosta' : 'Nosta auto radalle'); jumi = -3; }
  if (viestiT > 0 && (viestiT -= dt) <= 0) $('viesti').style.opacity = 0;
  $('valikko').hidden ? hud() : mittarit(); if (tarkistus) mittarit();
}
function ruutu(t) {
  requestAnimationFrame(ruutu); const oikea = (t - ed) / 1000; ed = t; if (!(oikea > 0)) return;
  // Hitaalla laitteella kuvan tarkkuutta lasketaan portaittain
  if (oikea < .2) { hidasta += oikea; if (++ruutuja === 60) { if (hidasta / 60 > .024 && tarkkuus > .75) { if (LAATU.tarkka && muisti.lue('laatu', 'auto') === 'auto') asetaLaatu('kevyt'); tarkkuus = Math.max(.75, tarkkuus * .8); koko(); } ruutuja = hidasta = 0; } }
  paivita(Math.min(oikea, .1)); R.render(S, K);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { tauko(); ani?.c.suspend(); } else if (tila === 'ajo') ani?.c.resume(); });

/* Valikko */
function tallenna() { muisti.kirjoita('asetus', asetus); }
const RADIOT = ['teho', 'auto', 'kam'];
function naytaAsetukset() {
  for (const k of RADIOT) for (const e of document.getElementsByName(k)) e.checked = +e.value === +asetus[k];
  for (const k of ['herkkyys', 'expo', 'kuollut']) { $(k).value = asetus[k]; $(k + 'Arvo').textContent = asetus[k] + ' %'; } $('gyro').checked = asetus.gyro; $('aani').checked = asetus.aani;

}
function avaaLehti(n) {
  if (n === 'netti' && demo.loppu()) n = 'aja';
  const v = $('valikko'); v.dataset.lehti = n; for (const e of v.querySelectorAll('[data-lehdet]')) e.hidden = !e.dataset.lehdet.split(' ').includes(n);
  for (const b of $('valilehdet').children) b.setAttribute('aria-selected', b.dataset.avaa === n); v.scrollTop = 0; demo.nayta(); if (n === 'netti') netti.lista(); K.userData.hyppy = true;
}
for (const b of $('valilehdet').children) b.addEventListener('click', () => avaaLehti(b.dataset.avaa));
for (const k of RADIOT) for (const e of document.getElementsByName(k)) e.addEventListener('change', () => { if (k === 'auto') vaihdaAuto(+e.value); else asetus[k] = +e.value; tallenna(); K.userData.hyppy = true; naytaAsetukset(); lataaParas(); netti.asetukset(); });
for (const k of ['herkkyys', 'expo', 'kuollut']) $(k).addEventListener('input', e => { asetus[k] = +e.target.value; $(k + 'Arvo').textContent = asetus[k] + ' %'; tallenna(); aset = { ...aset, herkkyys: asetus.herkkyys }; });
$('gyro').addEventListener('change', e => { asetus.gyro = e.target.checked; tallenna(); });
for (const e of document.getElementsByName('laatu')) { e.checked = e.value === muisti.lue('laatu', 'auto'); e.addEventListener('change', () => { muisti.kirjoita('laatu', e.value); asetaLaatu(e.value); rakennaMaailma(asetus.rata); tarkkuus = huippu(); koko(); }); }
$('aani').addEventListener('change', e => { asetus.aani = e.target.checked; tallenna(); aloitaAani(); });
$('bAja').addEventListener('click', () => { aloitaAani(); if (!demo.loppu()) tarkistaOhjain(harjoittele); });
$('bJatka').addEventListener('click', jatka); $('bLopeta').addEventListener('click', () => valikkoon('aja'));
$('bTauko').addEventListener('click', () => muoto === 'netti' || muoto === 'katso' ? netti.poistu() : tauko()); $('bKam').addEventListener('click', vaihdaKamera);
$('bNosta').addEventListener('click', () => { if (muoto === 'katso') { katsottava++; K.userData.hyppy = true; const o = seurattava(); viesti(o.nimi, 1); } else nosta(); });
for (const b of [$('bKalib'), $('tKalib')]) b.addEventListener('click', aloitaKalib); $('kPeru').addEventListener('click', lopetaKalib); $('tAja').addEventListener('click', hyvaksyTarkistus); $('tPeru').addEventListener('click', suljeTarkistus);
$('bTesti').addEventListener('click', () => { tarkistus = { jatko() {} }; naytaTarkistus(); }); $('bHid').hidden = !navigator.hid; $('bHid').addEventListener('click', etsiHid);
$('bNollaa').addEventListener('click', () => { const p = pelilaitteet().find(q => q.index === padId); if (p) { muisti.poista('kartta.' + p.id); paivitaOhjain(); viesti('Oletus palautettu'); } });
$('bHuoneeseen').addEventListener('click', () => avaaLehti('netti'));
