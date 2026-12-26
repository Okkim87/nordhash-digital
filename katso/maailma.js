'use strict';
/* Kaikki, mikä näkyy: valot, sali, metsä, ajoura, autot, pöly ja lumisade. */
const R = new THREE.WebGLRenderer({ canvas: $('kuva'), antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const S = new THREE.Scene(); S.background = new THREE.Color('#e9dcc4');
const K = new THREE.PerspectiveCamera(55, 1, .04, 170);
const taivasValo = new THREE.HemisphereLight('#fff6e6', '#8a6a4c', .9); S.add(taivasValo);
const aur = new THREE.DirectionalLight('#fff1da', 2.3); aur.castShadow = true; aur.shadow.mapSize.set(1024, 1024);
Object.assign(aur.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 26 }); aur.shadow.bias = -.0006; aur.shadow.normalBias = .01; S.add(aur, aur.target);
const AURINKO = new THREE.Vector3(-4, 11, 5); // auringon suunta autosta katsoen
/* Kuvan laatu: tarkka tai kevyt. Automaattinen valitsee kosketuslaitteelle kevyen. */
const LAATU = { tarkka: true, maarita(v) { this.tarkka = v === 'tarkka' || v !== 'kevyt' && !matchMedia('(pointer:coarse)').matches; const k = this.tarkka ? 2048 : 1024; if (aur.shadow.mapSize.x !== k) { aur.shadow.mapSize.set(k, k); aur.shadow.map?.dispose(); aur.shadow.map = null; } } };
LAATU.maarita(muisti.lue('laatu', 'auto'));
let maa = new THREE.Group(); S.add(maa); let LAVAZ = 11;
/** Heijastukset kuvataan valmiista radasta, joten maalipinta ja metalli peilaavat oikeaa salia tai metsää. */
const heijastin = new THREE.PMREMGenerator(R); let heijastus = null;
function kuvaaHeijastus() {
  const h = new THREE.Scene(), y = maa.position.y; h.background = S.background; h.fog = S.fog; h.add(maa, taivasValo.clone()); const v = aur.clone(); v.castShadow = false; h.add(v, v.target); maa.position.y = -.35; maa.updateMatrixWorld(true);
  heijastus?.dispose(); heijastus = heijastin.fromScene(h, .012, .1, 160); S.environment = heijastus.texture; maa.position.y = y; S.add(maa);
}
const mat = (color, roughness = .8, lisa = {}) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: .55, ...lisa });
/* Siemenellinen arvonta. Yksinkertainen kertolaskuarvonta jätti pintoihin kudosmaisen kuvion. */
const seka = a => { let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let siemen = 7; const arpa = () => seka(siemen = siemen + 0x6D2B79F5 | 0);
function piirros(w, h, fn, toisto) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (toisto) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...toisto); } return t;
}
const nukka = (vari, haj) => piirros(256, 256, (g, w, h) => {
  g.fillStyle = vari; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 15000; i++) { g.fillStyle = arpa() < .5 ? `rgba(0,0,0,${haj * arpa()})` : `rgba(255,255,255,${haj * .7 * arpa()})`; g.fillRect(arpa() * w, arpa() * h, 1.6, 1.6); }
}, [1, 1]);
/** Normaalikartta korkeuskuvasta (harmaasävyt 0–255, reunat jatkuvat saumatta). */
function normaalit(kork, w, voima) {
  const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), d = g.createImageData(w, w), H = (x, y) => kork[((y + w) % w) * w + (x + w) % w];
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const nx = (H(x - 1, y) - H(x + 1, y)) * voima, ny = (H(x, y + 1) - H(x, y - 1)) * voima, l = 1 / Math.hypot(nx, ny, 1), i = (y * w + x) * 4; d.data[i] = (nx * l * .5 + .5) * 255; d.data[i + 1] = (ny * l * .5 + .5) * 255; d.data[i + 2] = (l * .5 + .5) * 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** Neulahuopamatto: lyhyitä kuituja eri suuntiin. Palauttaa väri- ja normaalikartan. */
function huopa(vari, w = LAATU.tarkka ? 1024 : 512) {
  const k = new Float32Array(w * w).fill(.45), c = new THREE.Color(vari).convertLinearToSRGB(), n = w * w / 9;
  for (let i = 0; i < n; i++) { let x = arpa() * w, y = arpa() * w; const a = arpa() * 6.28, p = 3 + arpa() * 9, v = arpa(), dx = Math.cos(a), dy = Math.sin(a); for (let q = 0; q < p; q++) { const j = ((y | 0) % w + w) % w * w + ((x | 0) % w + w) % w; k[j] = k[j] * .35 + v * .65; x += dx; y += dy; } }
  const cv = document.createElement('canvas'); cv.width = cv.height = w; const g = cv.getContext('2d'), d = g.createImageData(w, w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = y * w + x, l = Math.sin(x / w * 6.283) * Math.sin(y / w * 12.566) * .03 + Math.sin(x / w * 18.85 + 1) * Math.cos(y / w * 6.283) * .025, v = .62 + k[i] * .76 + l; d.data[i * 4] = c.r * 255 * v; d.data[i * 4 + 1] = c.g * 255 * v; d.data[i * 4 + 2] = c.b * 255 * v; d.data[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 16;
  return { map, normalMap: LAATU.tarkka ? normaalit(k, w, 1.5) : null };
}
const huopaMat = (vari, toistoX, toistoY) => { const h = huopa(vari); for (const t of [h.map, h.normalMap]) t?.repeat.set(toistoX, toistoY); return new THREE.MeshStandardMaterial({ ...h, roughness: .97, envMapIntensity: .8 }); };
/** Pehmeä tumma liukuma seinän ja reunan juuressa. */
const liukuma = (h = 64) => piirros(4, h, (g, w, k) => { const l = g.createLinearGradient(0, 0, 0, k); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(.6, 'rgba(0,0,0,.2)'); l.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = l; g.fillRect(0, 0, w, k); });
const varjostin = () => new THREE.MeshBasicMaterial({ map: liukuma(), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 });
const lisaa = (geo, m, x = 0, y = 0, z = 0, mihin = maa) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); mihin.add(o); return o; };
const LAATIKKO = (a, b, c) => new THREE.BoxGeometry(a, b, c);

/* Mainokset radan varrella: [pohja, teksti, iso rivi, pieni rivi]. Kun koko peli tulee myyntiin, vaihda hinnan pieni rivi. */
const HINTA = ['#f2c230', '#1d1714', 'KOKO PELI 14,90 €', 'KERTAMAKSU · TULOSSA MYYNTIIN'];
const mainokset = () => [['#c8321f', '#fffaf2', 'PIKKURATA', ''], ['#15171a', '#fffaf2', 'NORDHASH.FI', 'AJA SELAIMESSA'], ['#fffaf2', '#c8321f', 'ILMAINEN DEMO 15 MIN', 'NORDHASH.FI'], ['#15171a', '#7fd3cb', RATATIETO.nimi.toUpperCase(), ''],
  HINTA, ['#1f4f8f', '#fffaf2', 'AJA KAVERIA VASTAAN', 'NETTIKISAT JA OMAT HUONEET'], ['#fffaf2', '#15171a', `${AUTOT.length} AUTOA · ${RADAT.length} RATAA`, 'KOKO PELISSÄ'], ['#1f6f66', '#fffaf2', 'KATSO KISOJA LIVENÄ', 'ILMAISEKSI NORDHASH.FI']];
/** Piirtää yhden mainoksen. Teksti pienenee, kunnes se mahtuu. */
function piirraMainos(g, x, y, w, h, [pohja, vari, iso, pieni]) {
  g.fillStyle = pohja; g.fillRect(x, y, w, h); g.fillStyle = vari; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rivi = (t, k, ky) => { do g.font = `800 ${k--}px "Saira Condensed","Arial Narrow",Arial`; while (g.measureText(t).width > w * .9); g.fillText(t, x + w / 2, y + h * ky); };
  if (pieni) { rivi(iso, h * .56, .4); rivi(pieni, h * .29, .8); } else rivi(iso, h * .72, .54);
}
/** Iso mainostaulu: logo, demo, hinta ja osoite. */
const tauluKuva = nro => piirros(1024, 384, (g, w, h) => {
  const [a, b, c, d] = nro ? [['#1f4f8f', '#fffaf2', 'AJA KAVERIA VASTAAN', ''], ['#1f4f8f', '#f2c230', 'NETTIKISAT PUHELIMELLA JA TIETOKONEELLA', ''], ['#fffaf2', '#c8321f', 'KATSO KISOJA ILMAISEKSI', ''], ['#15171a', '#fffaf2', 'NORDHASH.FI', '']] : [['#c8321f', '#fffaf2', 'PIKKURATA', ''], ['#c8321f', '#ffe2a8', 'RC-AUTOPELI SELAIMEEN', ''], ['#fffaf2', '#c8321f', 'ILMAINEN DEMO 15 MIN', ''], ['#15171a', '#fffaf2', 'NORDHASH.FI', '']];
  piirraMainos(g, 0, 0, w, h * .42, a); piirraMainos(g, 0, h * .4, w, h * .2, b); if (nro) piirraMainos(g, 0, h * .6, w, h * .2, c); else { piirraMainos(g, 0, h * .6, w / 2, h * .2, c); piirraMainos(g, w / 2, h * .6, w / 2, h * .2, HINTA); } piirraMainos(g, 0, h * .8, w, h * .2, d); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
});
/** Seinälakanat halleihin ja saliin. */
const seinalakanat = (y, z, lev) => [[-8.6, 0], [8.6, 1]].forEach(([x, n]) => { lisaa(new THREE.PlaneGeometry(lev, lev * .375), mat('#fff', .85, { map: tauluKuva(n) }), x, y, z); lisaa(LAATIKKO(lev + .1, .06, .06), mat('#3d434a', .5), x, y + lev * .1875 + .03, z); });

function rakennaSali() { // Liikuntasali
  const lattia = piirros(2048, 1400, (g, w, h) => {
    for (let y = 0; y < h; y += 14) for (let x = -arpa() * 300; x < w;) { const l = 160 + arpa() * 220, v = arpa() * 16; g.fillStyle = `rgb(${206 + v},${158 + v},${98 + v * .7})`; g.fillRect(x, y, l, 14); g.fillStyle = 'rgba(80,45,15,.35)'; g.fillRect(x, y, l, 1); g.fillRect(x, y, 1, 14); x += l; }
    const viiva = (c, x, y, a, b) => { g.strokeStyle = c; g.lineWidth = 5; g.strokeRect(x, y, a, b); };
    viiva('#1f5fae', 60, 60, w - 120, h - 120); viiva('#c8321f', 190, 24, w - 380, h - 48); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  });
  const l = lisaa(new THREE.PlaneGeometry(44, 30), mat('#fff', .38, { map: lattia }), 0, -.02, 0); l.rotation.x = -Math.PI / 2; l.receiveShadow = true;
  const seina = mat('#f0e6d2', .95), paneeli = mat('#c08a4e', .7);
  for (const [w, x, z, k] of [[44, 0, -15, 0], [44, 0, 15, Math.PI], [30, -22, 0, Math.PI / 2], [30, 22, 0, -Math.PI / 2]]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = k; maa.add(s);
    lisaa(new THREE.PlaneGeometry(w, 9), seina, 0, 4.5, 0, s); lisaa(LAATIKKO(w, 2.2, .08), paneeli, 0, 1.1, 0, s); lisaa(LAATIKKO(w, .07, .12), mat('#8d5f31'), 0, 2.22, 0, s);
    for (let i = -w / 2 + 3; i < w / 2 - 1; i += 4.75) { // yläikkunat
      lisaa(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.8, 3) }), i + .4, 6.2, .03, s);
      for (const u of [-1.8, -.6, .6, 1.8]) lisaa(LAATIKKO(.08, 2.3, .08), mat('#fff'), i + .4 + u, 6.2, .05, s);
      for (const u of [-1.12, 1.12]) lisaa(LAATIKKO(3.7, .09, .1), mat('#fff'), i + .4, 6.2 + u, .05, s);
    }
  }
  lisaa(new THREE.PlaneGeometry(44, 30), mat('#d8c7a8'), 0, 9, 0).rotation.x = Math.PI / 2;
  for (let x = -18; x <= 18; x += 6) { lisaa(LAATIKKO(.35, .6, 30), mat('#a87440'), x, 8.6, 0); lisaa(LAATIKKO(.5, .08, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.8, 8.2) }), x + 3, 8.5, 0); }
  // Koripallotelineet, ovet ja kello
  const levy = piirros(256, 160, (g, w, h) => { g.fillStyle = '#f5f3ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8321f'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.strokeRect(w / 2 - 38, 62, 76, 62); }), verkko = piirros(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = -64; i < 128; i += 13) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 40, 64); g.moveTo(i + 40, 0); g.lineTo(i, 64); g.stroke(); } });
  for (const u of [-1, 1]) { const s = new THREE.Group(); s.position.set(u * 21.9, 0, 0); s.rotation.y = -u * Math.PI / 2; maa.add(s); const t = mat('#3d434a', .5, { metalness: .4 }); for (const x of [-.7, .7]) lisaa(LAATIKKO(.08, .08, 1.7), t, x, 3.7, .85, s); lisaa(LAATIKKO(1.8, 1.08, .05), mat('#fff', .4, { map: levy }), 0, 3.5, 1.72, s); const r = lisaa(new THREE.TorusGeometry(.24, .016, 8, 28), mat('#e0541c', .4), 0, 3.12, 2.05, s); r.rotation.x = Math.PI / 2; lisaa(new THREE.CylinderGeometry(.24, .15, .42, 16, 1, true), new THREE.MeshLambertMaterial({ map: verkko, alphaTest: .5, side: THREE.DoubleSide }), 0, 2.9, 2.05, s);
    for (const x of [-7.4, -6.3]) { lisaa(LAATIKKO(1.06, 2.15, .1), mat('#7d4f28', .5), x, 1.08, .06, s); lisaa(LAATIKKO(.05, .16, .06), mat('#c9cdd0', .3, { metalness: .8 }), x + (x < -7 ? .4 : -.4), 1.05, .14, s); } }
  const kello = lisaa(new THREE.CylinderGeometry(.42, .42, .06, 32), [mat('#22262b'), mat('#fff', .4, { map: piirros(128, 128, g => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 128, 128); g.translate(64, 64); g.fillStyle = '#1d1714'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-2, -56, 4, i % 3 ? 8 : 14); g.restore(); } g.save(); g.rotate(.9); g.fillRect(-3, -32, 6, 36); g.restore(); g.rotate(4.3); g.fillRect(-2, -48, 4, 54); }) }), mat('#22262b')], 0, 4.1, -14.9); kello.rotation.x = Math.PI / 2;
  // Puolapuut takaseinällä
  const puu = mat('#d9a65e', .55), kuva = new THREE.InstancedMesh(LAATIKKO(1, .045, .045), puu, 14 * 12); const M = new THREE.Matrix4(); let n = 0;
  for (let i = 0; i < 12; i++) { const x = -20 + i * 1.04 + (i > 5 ? 28 : 0); for (let y = 0; y < 14; y++) kuva.setMatrixAt(n++, M.makeTranslation(x, .25 + y * .19, -14.75)); for (const u of [-.52, .52]) lisaa(LAATIKKO(.05, 2.9, .16), puu, x + u, 1.45, -14.8); }
  maa.add(kuva);
  // Lakanat
  const M8 = mainokset(), lakana = q => mat('#fff', .9, { map: piirros(1024, 160, (g, w, h) => piirraMainos(g, 0, 0, w, h, q)) });
  [M8[0], M8[4], M8[2]].forEach((q, i) => lisaa(new THREE.PlaneGeometry(6.4, 1), lakana(q), -8 + i * 8, .5, -9.1)); seinalakanat(3.7, -14.86, 5);
  for (let x = -11.2; x < 12; x += 3.2) lisaa(LAATIKKO(.05, 1, .05), mat('#444'), x, .5, -9.14);
  const sivu = lisaa(new THREE.PlaneGeometry(6.4, 1), lakana(M8[1]), 14.2, .5, 0); sivu.rotation.y = -Math.PI / 2;
  const sivu2 = lisaa(new THREE.PlaneGeometry(6.4, 1), lakana(M8[5]), -14.2, .5, 0); sivu2.rotation.y = Math.PI / 2;
  rakennaLava(8.5 + 2.9, true);
}
/** Kerhohalli: betonilattia, peltiseinät, valaisinrivit ja mainoslaidat radan ympärillä. */
function rakennaHalli() {
  const betoni = piirros(1024, 1024, (g, w, h) => {
    g.fillStyle = '#7f8184'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = arpa() * w, y = arpa() * h, r = 20 + arpa() * 120, v = arpa() < .5 ? '30,30,34' : '205,206,208', l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${v},${.05 * arpa()})`); l.addColorStop(1, `rgba(${v},0)`); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${arpa() < .5 ? '20,20,22' : '230,230,230'},${arpa() * .12})`; g.fillRect(arpa() * w, arpa() * h, 1.5, 1.5); } g.strokeStyle = 'rgba(35,35,38,.55)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
  }, [11, 7.5]);
  const l = lisaa(new THREE.PlaneGeometry(44, 30), mat('#fff', .34, { map: betoni, envMapIntensity: .9 }), 0, -.02, 0); l.rotation.x = -Math.PI / 2; l.receiveShadow = true;
  // Seinät: profiilipelti ylhäällä, tumma sokkeli alhaalla
  const pelti = piirros(256, 512, (g, w, h) => { for (let x = 0; x < w; x += 64) { const q = g.createLinearGradient(x, 0, x + 64, 0); for (const [t, c] of [[0, '#aeb4b9'], [.1, '#d9dde0'], [.45, '#cfd4d8'], [.55, '#8f969c'], [.65, '#b9bfc4'], [1, '#aeb4b9']]) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(x, 0, 64, h); } const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(10,12,16,.55)'); v.addColorStop(.45, 'rgba(10,12,16,.08)'); v.addColorStop(1, 'rgba(10,12,16,.25)'); g.fillStyle = v; g.fillRect(0, 0, w, h); });
  const seinaKuva = RATATIETO.id === 'savi' ? piirros(512, 512, (g, w, h) => { // tiiliseinä
    g.fillStyle = '#8b8178'; g.fillRect(0, 0, w, h); for (let r = 0; r < 32; r++) for (let x = r % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = `hsl(${10 + arpa() * 10},${26 + arpa() * 16}%,${26 + arpa() * 13}%)`; g.fillRect(x + 1.5, r * 16 + 1.5, 61, 13); g.fillStyle = `rgba(255,235,210,${arpa() * .09})`; g.fillRect(x + 1.5, r * 16 + 1.5, 61, 4); } const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(8,8,10,.6)'); v.addColorStop(.5, 'rgba(8,8,10,.1)'); v.addColorStop(1, 'rgba(20,12,8,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }) : RATATIETO.id === 'sprintti' ? piirros(512, 512, (g, w, h) => { // vaaleat elementit ja sininen raita
    g.fillStyle = '#d5d9db'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(60,70,80,${arpa() * .035})`; g.fillRect(arpa() * w, arpa() * h, 2 + arpa() * 5, 40 + arpa() * 160); } g.fillStyle = 'rgba(40,48,56,.5)'; for (let y = 0; y <= h; y += 128) g.fillRect(0, y - 1.5, w, 3); g.fillRect(0, 0, 3, h); g.fillStyle = '#23508f'; g.fillRect(0, h - 128, w, 44); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(10,14,20,.5)'); v.addColorStop(.5, 'rgba(10,14,20,.04)'); v.addColorStop(1, 'rgba(10,14,20,.18)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }) : pelti; if (seinaKuva !== pelti) pelti.dispose(); seinaKuva.wrapS = THREE.RepeatWrapping; const seinaLev = seinaKuva === pelti ? 1.6 : RATATIETO.id === 'savi' ? 3.4 : 5.5, metalli = seinaKuva === pelti;
  const sokkeli = mat('#2b3036', .8), lista = mat({ sprintti: '#23508f', savi: '#8a5a2b' }[RATATIETO.id] ?? '#c8321f', .5), palkki = mat('#4b5159', .55, { metalness: .4 }), varjo = varjostin();
  for (const [w, x, z, k] of [[44, 0, -15, 0], [44, 0, 15, Math.PI], [30, -22, 0, Math.PI / 2], [30, 22, 0, -Math.PI / 2]]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = k; maa.add(s); const t = seinaKuva.clone(); t.repeat.set(w / seinaLev, 1); t.needsUpdate = true;
    lisaa(new THREE.PlaneGeometry(w, 7), mat('#fff', metalli ? .6 : .9, { map: t, metalness: metalli ? .15 : 0 }), 0, 4.5, 0, s); lisaa(LAATIKKO(w, 1.3, .1), sokkeli, 0, .65, 0, s); lisaa(LAATIKKO(w, .1, .12), lista, 0, 1.32, 0, s);
    for (let i = -w / 2; i <= w / 2; i += 5.5) lisaa(LAATIKKO(.24, 8, .3), palkki, i, 4, .1, s); const v = lisaa(new THREE.PlaneGeometry(w, .9), varjo, 0, -.012, .45, s); v.rotation.x = -Math.PI / 2; v.rotation.z = Math.PI;
    for (let i = -w / 2 + 2.75; i < w / 2; i += 11) lisaa(new THREE.PlaneGeometry(4.2, .95), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.95, 2.3) }), i, 5.9, .06, s);
  }
  // Katto: ristikot ja valaisinputket
  lisaa(new THREE.PlaneGeometry(44, 30), mat('#3a3f45', .9), 0, 8, 0).rotation.x = Math.PI / 2; const valo = new THREE.MeshBasicMaterial({ color: new THREE.Color(11, 11, 10.6) }), kotelo = mat('#d6d9dc', .5);
  for (let x = -19.25; x <= 19.5; x += 5.5) { for (const y of [7.7, 6.9]) lisaa(LAATIKKO(.14, .12, 30), palkki, x, y, 0); const n = 20, r = new THREE.InstancedMesh(LAATIKKO(.05, 1.1, .05), palkki, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < n; i++) r.setMatrixAt(i, M.compose(new THREE.Vector3(x, 7.3, -14.2 + i * 1.5), q.setFromEuler(new THREE.Euler(i % 2 ? .85 : -.85, 0, 0)), new THREE.Vector3(1, 1, 1))); maa.add(r); }
  for (let x = -16.5; x <= 17; x += 5.5) for (let z = -11; z <= 11; z += 5.5) { lisaa(LAATIKKO(.34, .09, 3.4), kotelo, x, 6.78, z); lisaa(LAATIKKO(.26, .02, 3.3), valo, x, 6.725, z); }
  // Mainoslaidat
  const laita = piirros(4096, 128, (g, w, h) => mainokset().forEach((q, i) => { piirraMainos(g, i * w / 8, 0, w / 8, h, q); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * w / 8 - 2, 0, 4, h); })); seinalakanat(3.5, -14.6, 5);
  laita.wrapS = THREE.RepeatWrapping; const runko = mat('#22262b', .6);
  for (const [w, x, z, k] of [[27.8, 0, -9, 0], [27.8, 0, 9, Math.PI], [18, -13.9, 0, Math.PI / 2], [18, 13.9, 0, -Math.PI / 2]]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = k; maa.add(s); const t = laita.clone(); t.repeat.set(w / 17.6, 1); t.offset.x = k ? .5 : 0; t.needsUpdate = true;
    lisaa(new THREE.PlaneGeometry(w, .5), mat('#fff', .42, { map: t }), 0, .27, .022, s).receiveShadow = true; lisaa(LAATIKKO(w, .54, .04), runko, 0, .27, 0, s); lisaa(LAATIKKO(w, .025, .06), mat('#b9bec4', .35, { metalness: .8 }), 0, .55, 0, s); const v = lisaa(new THREE.PlaneGeometry(w, .3), varjo, 0, .001, .17, s); v.rotation.x = -Math.PI / 2; v.rotation.z = Math.PI;
  }
  // Nosto-ovi, uloskäynnit, ilmanvaihtoputki ja sammuttimet
  const ovi = piirros(256, 256, (g, w, h) => { g.fillStyle = '#9aa1a7'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { const l = g.createLinearGradient(0, y, 0, y + 32); l.addColorStop(0, 'rgba(255,255,255,.22)'); l.addColorStop(.85, 'rgba(0,0,0,.08)'); l.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = l; g.fillRect(0, y, w, 32); } }), kyltti2 = piirros(128, 64, g => { g.fillStyle = '#0f8a4a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#fff'; g.font = '700 30px Arial'; g.textAlign = 'center'; g.fillText('ULOS', 64, 43); });
  for (const [x, z, k] of [[-21.9, -4, Math.PI / 2], [21.9, 5, -Math.PI / 2]]) { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = k; maa.add(s); lisaa(LAATIKKO(4.4, 4.3, .1), palkki, 0, 2.15, 0, s); lisaa(new THREE.PlaneGeometry(4, 4), mat('#fff', .5, { map: ovi, metalness: .2 }), 0, 2, .07, s); lisaa(LAATIKKO(1.05, 2.15, .12), mat('#39424b', .6), 4.2, 1.07, .02, s); lisaa(new THREE.PlaneGeometry(.7, .32), new THREE.MeshBasicMaterial({ map: kyltti2 }), 4.2, 2.5, .1, s); const p = lisaa(new THREE.CylinderGeometry(.09, .09, .5, 12), mat('#c8201a', .3), 5.4, 1, .14, s); p.name = 'sammutin'; }
  const putki = lisaa(new THREE.CylinderGeometry(.38, .38, 43, 18), mat('#aab1b6', .35, { metalness: .6 }), 0, 6.2, -12.4); putki.rotation.z = Math.PI / 2; for (let x = -18; x <= 18; x += 6) lisaa(LAATIKKO(.5, .18, .5), palkki, x, 5.78, -12.4);
  // Varikkopöydät, laukut ja roskakorit takaseinällä
  for (let i = 0; i < 6; i++) { const x = -16 + i * 6.2; lisaa(LAATIKKO(2.4, .05, .8), mat('#d9dcdf', .5), x, .76, -13.6); for (const u of [-1.1, 1.1]) lisaa(LAATIKKO(.05, .76, .7), palkki, x + u, .38, -13.6); lisaa(LAATIKKO(.55, .32, .35), mat(['#1f5fae', '#22262b', '#c8321f'][i % 3], .5), x - .6, .95, -13.6); lisaa(LAATIKKO(.36, .2, .25), mat('#f2c230', .5), x + .5, .89, -13.6); }
  rakennaLava(11.4, true);
}
/** Kuljettajien lava ja kuskit. */
function rakennaLava(lz, poydat) {
  LAVAZ = lz;
  // Kuljettajien lava ja kuskit
  const lauta = piirros(512, 128, (g, w, h) => { for (let y = 0; y < h; y += 21) for (let x = -arpa() * 200; x < w; x += 260) { const l = 30 + arpa() * 13; g.fillStyle = `hsl(28,${20 + arpa() * 12}%,${l}%)`; g.fillRect(x, y, 260, 21); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${arpa() < .6 ? '30,18,8' : '235,205,165'},${arpa() * .16})`; g.fillRect(x + arpa() * 200, y + arpa() * 20, 30 + arpa() * 120, 1); } g.fillStyle = 'rgba(15,8,3,.7)'; g.fillRect(x, y, 260, 1.5); g.fillRect(x, y, 1.5, 21); } }); lauta.wrapS = lauta.wrapT = THREE.RepeatWrapping; lauta.repeat.set(4, 1.4);
  if (poydat) lisaa(LAATIKKO(13, 1.1, 1.8), mat('#fff', .85, { map: lauta }), 0, .55, lz);
  else { const puu = mat('#b08a5c', .9), J = [], V = [], W = []; for (let x = -6.4; x <= 6.5; x += 1.6) for (const z of [-.8, .8]) { J.push([x, .52, lz + z, 1]); if (x < 6) { V.push([x + .8, .52, lz + z, 1]); W.push([x + .8, .52, lz + z, 1]); } } kopioi(LAATIKKO(.12, 1.08, .12), puu, J, true); kopioi(LAATIKKO(1.86, .09, .05).rotateZ(.55), puu, V, true); kopioi(LAATIKKO(1.86, .09, .05).rotateZ(-.55).translate(0, 0, .05), puu, W, true); lisaa(LAATIKKO(13, .16, 1.8), mat('#fff', .85, { map: lauta }), 0, 1, lz).castShadow = true; lisaa(new THREE.PlaneGeometry(13, 1.8), mat('#1d1712', 1), 0, .004, lz).rotation.x = -Math.PI / 2; } lisaa(LAATIKKO(13.1, .07, 1.9), mat('#6b5a48', .8), 0, 1.09, lz); lisaa(LAATIKKO(13, .06, .06), mat('#333'), 0, 2, lz - .9); for (let x = -6.4; x <= 6.5; x += 1.6) lisaa(LAATIKKO(.05, .95, .05), mat('#333'), x, 1.55, lz - .9);
  const paidat = ['#1f5fae', '#c8321f', '#f2c230', '#2d2a28'];
  [-5, -3.4, 3.2, 5].forEach((x, i) => { const v = mat(paidat[i]), h = new THREE.Group(); h.position.set(x, 1.1, lz - .2); maa.add(h);
    for (const u of [-.1, .1]) lisaa(new THREE.CapsuleGeometry(.075, .65, 3, 8), mat('#2a3550'), u, .4, 0, h);
    lisaa(new THREE.CapsuleGeometry(.19, .42, 4, 10), v, 0, 1.12, 0, h); lisaa(new THREE.SphereGeometry(.12, 14, 10), mat('#e2b08c'), 0, 1.58, 0, h); lisaa(new THREE.SphereGeometry(.126, 14, 7, 0, 7, 0, 1.4), v, 0, 1.6, 0, h);
    for (const u of [-1, 1]) { const k = lisaa(new THREE.CapsuleGeometry(.05, .36, 3, 6), v, u * .19, 1.1, -.18, h); k.rotation.set(1.15, 0, u * -.35); }
    lisaa(LAATIKKO(.15, .12, .08), mat('#111'), 0, 1.02, -.4, h); });
  if (poydat) for (const x of [-12.5, 10, 13]) { lisaa(LAATIKKO(2, .05, .8), mat('#e9e4da'), x, .75, lz + .2); for (const u of [-.9, .9]) lisaa(LAATIKKO(.05, .75, .7), mat('#777'), x + u, .37, lz + .2); lisaa(LAATIKKO(.4, .2, .25), mat(x > 11 ? '#c8321f' : '#1f5fae'), x - .4, .88, lz + .2); }
}
/* ---- Maanpinnat. Kuvat lasketaan kohinasta ja korsista, joten niissä ei ole valokuvia eikä saumoja. ---- */
const kohinat = new Map();
/** Saumaton kohina 0–1, w × w. solut = karkeimman kerroksen ruudut. */
function kohina(w, solut, kerrokset, s0 = 1) {
  const avain = [w, solut, kerrokset, s0].join(); if (kohinat.has(avain)) return kohinat.get(avain);
  const ulos = new Float32Array(w * w); let s = s0 * 7919 + 13, voima = 1, summa = 0; const r = () => seka(s = s + 0x6D2B79F5 | 0);
  for (let o = 0; o < kerrokset; o++, voima *= .52) {
    const n = Math.min(w >> 2, solut << o), L = Float32Array.from({ length: n * n }, r), xi = new Uint16Array(w), xj = new Uint16Array(w), xf = new Float32Array(w); summa += voima;
    for (let x = 0; x < w; x++) { const q = x / w * n, i = q | 0, f = q - i; xi[x] = i; xj[x] = (i + 1) % n; xf[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < w; y++) { const a = xi[y] * n, b = xj[y] * n, g = xf[y]; for (let x = 0; x < w; x++) { const i = xi[x], j = xj[x], f = xf[x], p = L[a + i] + (L[a + j] - L[a + i]) * f, q = L[b + i] + (L[b + j] - L[b + i]) * f; ulos[y * w + x] += (p + (q - p) * g) * voima; } }
  }
  for (let i = 0; i < ulos.length; i++) ulos[i] = rajaa((ulos[i] / summa - .5) * 1.7 + .5, 0, 1);
  kohinat.set(avain, ulos); return ulos;
}
/** Kohinan arvo maailman pisteessä; m = ruudun koko metreinä. */
const KOH = 256, laikku = (x, z, m) => { const k = kohina(KOH, 8, 4, 5), a = x / m * KOH / 8, b = z / m * KOH / 8, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, h = (p, q) => k[(q & 255) * KOH + (p & 255)]; return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g); };
const pehmea = (a, b, v) => { const t = rajaa((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* Pinnan resepti: vari ja vari2 = sävyn ääripäät, leima piirtää kivet, korret tai halkeamat korkeus- ja sävykarttaan. */
const kivia = (n, r0, r1) => (k, s, w) => { for (let i = 0; i < n; i++) { const x = arpa() * w | 0, y = arpa() * w | 0, r = (r0 + arpa() ** 3 * r1) * w / 512, t = .82 + arpa() ** 2 * .5, q = Math.ceil(r), li = .7 + arpa() * .6; for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const d = (a * a * li + b * b / li) / (r * r); if (d >= 1) continue; const j = ((y + b + w) % w) * w + (x + a + w) % w, h = Math.sqrt(1 - d); k[j] = Math.max(k[j], .45 + h * .5); s[j] = lerp(s[j], t * (.75 + h * .3), .8); } } };
const korsia = (tih, pit, suunta = 6.28) => (k, s, w) => { for (let i = 0; i < w * w * tih; i++) { let x = arpa() * w, y = arpa() * w; const a = arpa() * suunta - suunta / 2 + 1.57, p = (.4 + arpa()) * pit * w / 512, v = arpa(), dx = Math.cos(a), dy = Math.sin(a), t = .5 + v * .9; for (let q = 0; q < p; q++) { const j = ((y | 0) + w) % w * w + ((x | 0) + w) % w; k[j] = k[j] * .3 + v * .7; s[j] = s[j] * .3 + t * (.7 + .4 * q / p) * .7; x += dx; y += dy; } } };
const halkeamia = (n, savy, syv) => (k, s, w) => { for (let i = 0; i < n; i++) { let x = arpa() * w, y = arpa() * w, a = arpa() * 6.28; for (let q = 0; q < w * (.3 + arpa() * .6); q++) { const j = ((y | 0) + w) % w * w + ((x | 0) + w) % w; k[j] += syv; s[j] *= savy; if (arpa() < .3) s[(j + 1) % (w * w)] *= lerp(1, savy, .5); a += (arpa() - .5) * .5; x += Math.cos(a); y += Math.sin(a); } } };
const hiutaleita = (n, t) => (k, s, w) => { for (let i = 0; i < w * w * n; i++) s[arpa() * w * w | 0] *= 1 + (arpa() - .5) * t; };
const RESEPTIT = {
  sora: { vari: '#a98e6d', vari2: '#745a40', koko: 1.5, voima: 3.2, leimat: [hiutaleita(.5, .4), kivia(1100, .9, 4)] },
  irtosora: { vari: '#bda583', vari2: '#8a704f', koko: 1.7, voima: 4, leimat: [hiutaleita(.5, .4), kivia(2600, 1, 7)] },
  multa: { vari: '#80634a', vari2: '#4d3827', koko: 1.6, voima: 3.2, leimat: [korsia(.012, 16), hiutaleita(.4, .5), kivia(350, 1, 5)] },
  karike: { vari: '#7d6a45', vari2: '#443a26', koko: 1.5, voima: 4, leimat: [korsia(.05, 18), kivia(60, 2, 8)] },
  savi: { vari: '#a06446', vari2: '#79452f', koko: 1.6, voima: 1.7, leimat: [hiutaleita(.5, .22), halkeamia(5, .82, -.12), kivia(70, .8, 2.5)] },
  savimuru: { vari: '#94553a', vari2: '#653421', koko: 1.4, voima: 4.2, leimat: [hiutaleita(.5, .4), kivia(1500, 1.2, 9)] },
  asfaltti: { vari: '#5b5c5e', vari2: '#434446', koko: 1.1, voima: 1.6, leimat: [hiutaleita(1, .45), kivia(9000, .9, 1.6)] },
  vanhaasfaltti: { vari: '#8f8d88', vari2: '#6f6e6b', koko: 2.2, voima: 2.4, leimat: [hiutaleita(1, .4), kivia(6000, .8, 1.4), halkeamia(4, .5, -.3)] },
  tekonurmi: { vari: '#668c48', vari2: '#456631', koko: .8, voima: 2.6, leimat: [korsia(.16, 11, 1.7)] },
  ruoho: { vari: '#7f8b45', vari2: '#4a5d2a', koko: 1.6, voima: 4, leimat: [korsia(.14, 15, 2.6), hiutaleita(.1, .7)] },
  lumi: { vari: '#eef4f9', vari2: '#d3e0ec', koko: 2, voima: 5, leimat: [hiutaleita(.35, .1)] },
  polku: { vari: '#dbe6ee', vari2: '#b3c6d6', koko: 1.3, voima: 5, leimat: [korsia(.02, 26, .5), hiutaleita(.4, .16)] },
  jaa: { vari: '#b7c6cd', vari2: '#8599a4', koko: 2.6, voima: .8, leimat: [halkeamia(9, 1.22, .06), korsia(.0016, 70), hiutaleita(.2, .12)] }
};
function pintakuva(nimi) {
  const o = RESEPTIT[nimi], w = LAATU.tarkka ? 1024 : 512, a = kohina(w, 4, 5, 2), b = kohina(w, 32, 2, 3), k = new Float32Array(w * w), s = new Float32Array(w * w).fill(1);
  for (let i = 0; i < k.length; i++) k[i] = a[i] * .5 + b[i] * .12 + arpa() * .1;
  for (const l of o.leimat) l(k, s, w);
  const c1 = new THREE.Color(o.vari).convertLinearToSRGB(), c2 = new THREE.Color(o.vari2).convertLinearToSRGB(), cv = document.createElement('canvas'); cv.width = cv.height = w; const g = cv.getContext('2d'), d = g.createImageData(w, w), D = d.data;
  for (let i = 0; i < k.length; i++) { const t = rajaa(a[i] * .65 + b[i] * .35, 0, 1), v = s[i] * 255; D[i * 4] = lerp(c2.r, c1.r, t) * v; D[i * 4 + 1] = lerp(c2.g, c1.g, t) * v; D[i * 4 + 2] = lerp(c2.b, c1.b, t) * v; D[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = LAATU.tarkka ? 16 : 6;
  return { map, normalMap: normaalit(k, w, o.voima * w / 1024), koko: o.koko };
}
/** Maamateriaali. UV on metreinä. nimi2 = toinen pinta, joka sekoittuu kärkipisteiden arvon "seos" mukaan. */
function maaMat(nimi, karheus = 1, lisa = {}, nimi2) {
  const a = pintakuva(nimi); for (const t of [a.map, a.normalMap]) t.repeat.set(1 / a.koko, 1 / a.koko);
  const m = new THREE.MeshStandardMaterial({ map: a.map, normalMap: a.normalMap, roughness: karheus, envMapIntensity: .35, vertexColors: true, ...lisa });
  if (nimi2) {
    const b = pintakuva(nimi2); m.userData.kuvat = [b.map, b.normalMap]; const suhde = a.koko / b.koko;
    m.onBeforeCompile = s => { s.uniforms.map2 = { value: b.map }; s.uniforms.norm2 = { value: b.normalMap };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float seos;varying float vSeos;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvSeos=seos;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeos;uniform sampler2D map2,norm2;float osuus;').replace('#include <map_fragment>', `vec4 p1=texture2D(map,vMapUv),p2=texture2D(map2,vMapUv*${suhde.toFixed(4)});float e1=dot(p1.rgb,vec3(.6)),e2=dot(p2.rgb,vec3(.6));osuus=smoothstep(.35,.65,vSeos+(e2-e1)*.5);diffuseColor*=mix(p1,p2,osuus);`).replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz', `mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(norm2,vNormalMapUv*${suhde.toFixed(4)}).xyz,osuus)`)); };
    m.customProgramCacheKey = () => 'maa' + suhde.toFixed(4);
  }
  return m;
}
/** Etäisyys radan keskilinjasta. */
const radasta = (x, z) => { let p = 1e9; for (let i = 0; i < N; i += 3) { const q = RATA[i], d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < p) p = d; } return Math.sqrt(p); };
/* Kuljettajien lavan ja telttojen paikka pidetään tasaisena. */
const lavanVieri = (x, z) => z < 0 ? 1 : Math.max(pehmea(20, 24, Math.abs(x)), pehmea(17.5, 22, z));
/** Maaston korkeus. Ajouran kohdalla ja sen vieressä se on aina nolla, joten mäki ei voi osua radalle. */
let maastonKorkeus = () => 0;
function rakennaMaasto(pinta, reuna, kork, seos, savy) {
  const akseli = (a, b) => { const q = []; for (let v = 0; v < a; v += .5) q.push(v); for (let v = a, d = .7; v < b; v += d, d *= 1.13) q.push(v); q.push(b); return [...q.slice(1).reverse().map(v => -v), ...q]; }, X = akseli(25, 90), Z = akseli(19, 90), w = X.length, h = Z.length;
  const P = new Float32Array(w * h * 3), U = new Float32Array(w * h * 2), C = new Float32Array(w * h * 3), E = new Float32Array(w * h), I = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * w + i, x = X[i], z = Z[j], d = radasta(x, z) - PUOLI; P.set([x, kork(x, z, d) - .022, z], n * 3); U.set([x, z], n * 2); E[n] = seos(x, z, d); const s = savy(x, z, d) * (.78 + laikku(x, z, 5) * .44); C.set([s, s, s], n * 3); if (i && j) I.push(n - w - 1, n - 1, n - w, n - w, n - 1, n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('seos', new THREE.BufferAttribute(E, 1)); g.setIndex(I); g.computeVertexNormals();
  const o = lisaa(g, maaMat(pinta, 1, { envMapIntensity: .3 }, reuna)); o.receiveShadow = true; o.name = 'maasto';
  maastonKorkeus = (x, z) => kork(x, z, radasta(x, z) - PUOLI) - .022; return o;
}
/* ---- Puut, heinät ja kivet ---- */
const PUUT = {
  kuusi: (lumi, k) => piirros(256, 512, (g, w, h) => {
    g.fillStyle = '#3b2c20'; g.fillRect(w / 2 - 5, h * .3, 10, h * .7); g.lineCap = 'round'; const kr = 74 + k * 6;
    for (let i = 0; i < kr; i++) { const t = i / kr, y = 8 + t * (h - 46), lev = (6 + t ** .82 * w * .46) * (.72 + arpa() * .34); for (const u of [-1, 1]) for (let q = 0; q < 6; q++) { const l = lev * (.45 + arpa() * .55), pu = l * (.2 + arpa() * .25), kir = arpa(); g.lineWidth = 1.5 + arpa() * 3; g.strokeStyle = `hsl(${86 + arpa() * 44},${18 + arpa() * 16}%,${7 + kir * 17 + (u < 0 ? 4 : 0) + (1 - t) * 3}%)`; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + u * l * .6, y + pu * .2, w / 2 + u * l, y + pu); g.stroke(); g.lineWidth = 1.3; for (let n = 0; n < 5; n++) { const x = w / 2 + u * l * (.35 + n * .15), yy = y + pu * (.2 + n * .17); g.beginPath(); g.moveTo(x, yy); g.lineTo(x + u * 3, yy + 6 + arpa() * 9); g.stroke(); } if (lumi && arpa() < .4) { g.strokeStyle = `rgb(${205 + kir * 45},${218 + kir * 32},${232 + kir * 16})`; g.lineWidth = 2 + arpa() * 4; g.beginPath(); g.moveTo(w / 2 + u * l * arpa() * .4, y - 2); g.quadraticCurveTo(w / 2 + u * l * .65, y + pu * .25 - 3, w / 2 + u * l * .97, y + pu * .9 - 3); g.stroke(); } } }
  }),
  manty: lumi => piirros(256, 512, (g, w, h) => {
    const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#b5703e'); r.addColorStop(.5, '#9a6040'); r.addColorStop(1, '#4f3a2c'); g.strokeStyle = r; g.lineWidth = 11; g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + 12, h * .5, w / 2 - 3, 40); g.stroke();
    for (let i = 0; i < 34; i++) { const t = arpa(), y = 26 + t * h * .42, u = arpa() < .5 ? -1 : 1, x = w / 2 + u * (12 + arpa() * w * .33 * Math.sin(.5 + t * 2.4)); g.strokeStyle = '#7d5237'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, y + 22); g.lineTo(x, y); g.stroke(); for (let n = 0; n < 130; n++) { const a = arpa() * 6.28, s = Math.sqrt(arpa()), px = x + Math.cos(a) * s * 30, py = y + Math.sin(a) * s * 15; g.strokeStyle = lumi && py < y - 2 && arpa() < .7 ? '#e8f0f6' : `hsl(${88 + arpa() * 40},${24 + arpa() * 16}%,${12 + arpa() * 14 + (y - py) * .5}%)`; g.lineWidth = 1.8; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (arpa() - .5) * 9, py - 3 - arpa() * 6); g.stroke(); } }
  }),
  koivu: lumi => piirros(256, 512, (g, w, h) => {
    g.strokeStyle = '#ddd9cf'; g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 - 14, h * .5, w / 2 + 4, 50); g.stroke(); for (let i = 0; i < 30; i++) { g.fillStyle = '#2b2825'; g.fillRect(w / 2 - 12 + arpa() * 12, h * .3 + arpa() * h * .7, 3 + arpa() * 6, 2 + arpa() * 2); }
    for (let i = 0; i < 46; i++) { const t = arpa(), y = 50 + t * h * .55, u = arpa() < .5 ? -1 : 1, l = (30 + arpa() * 62) * Math.sin(.6 + t * 2.1); g.strokeStyle = '#5a4a42'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w / 2, y + 30); g.quadraticCurveTo(w / 2 + u * l * .7, y - 20, w / 2 + u * l, y + 26); g.stroke(); for (let n = 0; n < (lumi ? 12 : 85); n++) { const f = arpa(); g.fillStyle = lumi ? 'rgba(232,240,247,.95)' : `hsl(${74 + arpa() * 30},${26 + arpa() * 16}%,${17 + arpa() * 19}%)`; g.fillRect(w / 2 + u * l * (.3 + f * .8) + (arpa() - .5) * 26, y - 8 + f * 28 + (arpa() - .5) * 34, 3 + arpa() * 3, 3 + arpa() * 3); } }
  })
};
/** Ristiin asetetut kuvapinnat. Normaalit osoittavat ylös, jotta valo on tasainen. */
function ristikko(lev, kork, levyja) { const P = [], U = [], Q = [], I = []; for (let k = 0; k < levyja; k++) { const a = k / levyja * Math.PI, c = Math.cos(a) * lev / 2, s = Math.sin(a) * lev / 2, n = P.length / 3; P.push(-c, 0, -s, c, 0, s, -c, kork, -s, c, kork, s); U.push(0, 0, 1, 0, 0, 1, 1, 1); for (let q = 0; q < 4; q++) Q.push(0, 1, 0); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); for (let i = 0, n = I.length; i < n; i += 3) I.push(I[i], I[i + 2], I[i + 1]); g.setIndex(I); return g; }
const lehtiMat = (map, raja = .4) => new THREE.MeshLambertMaterial({ map, alphaTest: raja, alphaToCoverage: true }); // molemmat puolet ovat geometriassa, jotta takapuoli ei jää mustaksi
/** Kopioita samasta esineestä: paikat [x, y, z, koko, kierto, venytys]. */
function kopioi(geo, m, paikat, varjo) { const o = new THREE.InstancedMesh(geo, m, Math.max(1, paikat.length)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); o.count = paikat.length; paikat.forEach(([x, y, z, s, r = 0, v = 1], i) => o.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, r, 0)), new THREE.Vector3(s, s * v, s)))); if (varjo) o.castShadow = o.receiveShadow = true; maa.add(o); return o; }
/** Arpoo paikkoja maastosta. d0–d1 = etäisyys radan reunasta. */
function arvoPaikat(n, X, Z, d0, d1, ehto, tee) { const p = []; for (let i = 0; i < n * 14 && p.length < n; i++) { const x = (arpa() * 2 - 1) * X, z = (arpa() * 2 - 1) * Z, d = radasta(x, z) - PUOLI; if (d < d0 || d > d1 || !ehto(x, z, d)) continue; p.push(tee(x, z, maastonKorkeus(x, z), d)); } return p; }
const kivi = () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, .72 + arpa() * .45); const s = m.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * .62, p.getZ(i) * s); } g.computeVertexNormals(); return g; };
const heinatupas = (vari, n = 46) => piirros(128, 64, (g, w, h) => { for (let i = 0; i < n; i++) { const x = w * (.2 + arpa() * .6), k = h * (.4 + arpa() * .55), u = (arpa() - .5) * 46; g.strokeStyle = `hsl(${vari + arpa() * 28},${28 + arpa() * 22}%,${20 + arpa() * 26}%)`; g.lineWidth = 1.6 + arpa() * 1.4; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + u * .2, h - k * .6, x + u, h - k); g.stroke(); } });
/** Taivas: liukuma, pilvet ja auringon hehku. */
function rakennaTaivas(lumi, meri) {
  const w = 512, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h), k = kohina(512, 6, 6, 9), V = (lumi ? ['#5f8fc4', '#a9c0da', '#f3d6c0'] : ['#3f7fc6', '#86b4e0', '#dce8ee']).map(q => new THREE.Color(q).convertLinearToSRGB());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = 1 - y / (h * .5), a = rajaa(e, 0, 1), t = a < .28 ? a / .28 : 1, v = a < .28 ? 0 : (a - .28) / .72, py = 40 / (a * 5 + .35) + 3, p = k[(Math.floor(py * 14) & 511) * 512 + (x + Math.floor(py * 9) & 511)], pi = pehmea(lumi ? .5 : .54, lumi ? .95 : .82, p) * pehmea(.02, .2, a) * (lumi ? .55 : .9), va = .86 + .14 * pehmea(.6, .9, p), au = Math.exp(-(((x - w * .62) / 60) ** 2) - ((a - (lumi ? .12 : .5)) / .22) ** 2) * (lumi ? .3 : .14), j = (y * w + x) * 4;
    for (const [n, f] of [[0, 'r'], [1, 'g'], [2, 'b']]) { let s = v > 0 ? lerp(V[1][f], V[0][f], v) : lerp(V[2][f], V[1][f], t); s = lerp(s, (lumi ? [1, .93, .9] : [1, 1, 1])[n] * (1.03 - (1 - va)), pi); d.data[j + n] = Math.min(255, (s + au * [1, .85, .6][n]) * 255); } d.data[j + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  lisaa(new THREE.SphereGeometry(150, 32, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false }));
  // Metsän reuna horisontissa
  const metsa = piirros(1024, 128, (g, w, h) => { for (const [n, l, s, y0] of lumi ? [[190, 74, 20, .35], [170, 62, 22, .15]] : [[190, 58, 16, .35], [170, 38, 20, .15]]) { for (let i = 0; i < n; i++) { const x = arpa() * w, k = h * (.35 + arpa() * .32 + y0 * .3), q = 9 + arpa() * 9; g.fillStyle = `hsl(${lumi ? 205 : 118 + arpa() * 30},${s}%,${l * (lumi ? 1 : .7) + arpa() * 6}%)`; for (const o of [-w, 0, w]) { g.beginPath(); g.moveTo(x + o, h - k); for (let r = 1; r <= 6; r++) { g.lineTo(x + o + q * r / 6 + 2, h - k + k * r / 6); g.lineTo(x + o + q * r / 6 - 2, h - k + k * r / 6); } g.lineTo(x + o - q, h); g.closePath(); g.fill(); } } } const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, lumi ? 'rgba(226,222,226,.6)' : 'rgba(205,220,222,.45)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = f; g.fillRect(0, 0, w, h); }, [meri ? 4 : 7, 1]); metsa.wrapT = THREE.ClampToEdgeWrapping;
  lisaa(new THREE.CylinderGeometry(88, 88, 17, 48, 1, true, meri ? -Math.PI * .42 : 0, meri ? Math.PI * .84 : Math.PI * 2), new THREE.MeshBasicMaterial({ map: metsa, side: THREE.DoubleSide, alphaTest: .5, fog: false, toneMapped: false }), 0, 7.4, 0);
}
/** Metsä, taivas ja maasto ulkoradoille. */
function rakennaUlko() {
  const pinta = RATATIETO.pinta, id = RATATIETO.id, nurmi = pinta === 'nurmi', asfaltti = pinta === 'asfaltti', lumi = pinta === 'lumi', metsa = id === 'metsa', meri = id === 'satama', kuoppa = pinta === 'sora' && !metsa, tarkka = LAATU.tarkka;
  rakennaTaivas(lumi, meri);
  const kentta = asfaltti ? [30, 18] : nurmi ? [23, 14.6] : null, ulkona = (x, z) => Math.max(Math.abs(x) - kentta[0], Math.abs(z) - kentta[1]);
  // Korkeus: d on etäisyys radan reunasta. Kentillä maa on tasainen, montuissa reunalla on leikattu rinne.
  const kork = (x, z, d) => { const n = laikku(x + 40, z, 9), m = laikku(x, z + 90, 26), kauas = pehmea(4, 26, d); if (meri && z < -17.6) return -.5; const v = lavanVieri(x, z);
    if (kentta) { const u = ulkona(x, z); return v * pehmea(1, 16, u) * (n * .5 + m * 2.2) * (meri && z < 0 ? .15 : 1); }
    return (pehmea(.7, 3, d) * n * (lumi ? .3 : .16) + (kuoppa ? pehmea(2.6, 5.6, d) * (.9 + n * .9) : pehmea(2, 8, d) * n * .8) + kauas * m * 3) * v; };
  const seos = (x, z, d) => { const n = laikku(x, z, 2.2) - .5; if (kentta) return meri && z < 0 && Math.abs(x) < 60 ? 0 : pehmea(-.6, 1.6, ulkona(x, z) + n * 2.5); return lumi ? pehmea(-.2, .8, d + n) : metsa ? pehmea(.1, 1.3, d + n * 1.6) : id === 'iso' ? pehmea(.1, .5, d + n * .5) : pehmea(4.4, 6.4, d + n * 3.4) * lavanVieri(x, z) + pehmea(.55, .8, laikku(x, z, 3)) * pehmea(.5, 1.4, d) * .55; };
  // Puiden paikat arvotaan ensin, jotta maa voi tummua niiden alla
  const puita = [], tila = (x, z, d) => (kentta ? ulkona(x, z) > 2.5 : d > (metsa ? 3 : 5.5)) && !(meri && z < 14) && lavanVieri(x, z) > .8 && !(id === 'lentokentta' && z < -14 && z > -30 && Math.abs(x) < 26);
  for (let i = 0; i < 1500 && puita.length < (tarkka ? 170 : 120); i++) { const a = arpa() * 6.283, r = 1 + arpa() ** 1.6 * 1.7, x = Math.cos(a) * 21 * r, z = Math.sin(a) * 15 * r, d = radasta(x, z) - PUOLI; if (tila(x, z, d) && !puita.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 2.6)) puita.push([x, z, arpa()]); }
  const varjossa = (x, z) => { let s = 1; for (const p of puita) { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < 7) s = Math.min(s, .52 + q * .07); } return s; };
  rakennaMaasto(...(lumi ? ['polku', 'lumi'] : asfaltti ? ['vanhaasfaltti', 'ruoho'] : nurmi ? ['tekonurmi', 'ruoho'] : metsa ? ['multa', 'karike'] : ['irtosora', 'ruoho']), kork, seos, (x, z, d) => (lumi ? .9 + .1 * varjossa(x, z) : varjossa(x, z)) * (nurmi && ulkona(x, z) < 0 ? Math.floor((x + 60) / 2.4) % 2 ? .93 : 1.07 : 1) * (.86 + .14 * pehmea(0, .7, d)));
  // Puut: kuvat ovat 1 × 2 -suhteessa, korkeus metreinä. Autoon nähden puut ovat oikean kokoisia.
  const lajit = metsa || lumi ? [['kuusi', 0], ['kuusi', 1], ['manty'], ['koivu']] : [['kuusi', 0], ['koivu'], ['manty'], ['koivu']], raja = metsa ? [.42, .7, .9] : lumi ? [.4, .74, .88] : [.38, .66, .86];
  lajit.forEach(([l, k], n) => { const L = puita.filter(p => (raja.findIndex(q => p[2] < q) + 4) % 4 === (n === 3 ? 3 : n)); kopioi(ristikko(.5, 1, tarkka ? 3 : 2), lehtiMat(PUUT[l](lumi, k)), L.map(([x, z, s]) => { const q = 6 + (s * 97 % 1) * 6.5; return [x, maastonKorkeus(x, z) - .15, z, q, s * 40, 1]; })); });
  // Kivet ja heinätupot
  const vapaa = (x, z) => !(meri && z < -17) && !(Math.abs(x) < 7.5 && z > 11.8 && z < 15), kivia_ = (n, d0, d1, a, b, v) => { if (n) kopioi(kivi(), mat(v, .95, { envMapIntensity: .3 }), arvoPaikat(n, 27, 21, d0, d1, vapaa, (x, z, y) => { const s = a + arpa() ** 3 * b; return [x, y + s * .15, z, s, arpa() * 6]; }), true); };
  if (!kentta) { kivia_(lumi ? 14 : 150, .2, 5, .015, .06, lumi ? '#8b9199' : '#8d7c66'); kivia_(lumi ? 10 : 34, 1.6, 9, .12, .45, lumi ? '#7d848d' : '#7b746a'); }
  const tupas = lumi ? 34 : metsa ? 74 : 66, heinia = tarkka ? 900 : 420;
  if (!lumi) kopioi(ristikko(1, .5, 2), lehtiMat(heinatupas(tupas), .35), arvoPaikat(heinia, 27, 20, kentta ? 1 : .3, 14, (x, z, d) => vapaa(x, z) && (kentta ? ulkona(x, z) > .2 : metsa || id === 'iso' || d > 3.6 || laikku(x, z, 3) > .58), (x, z, y, d) => [x, y - .01, z, .16 + arpa() * .3 + Math.min(.35, Math.max(0, d - 3) * .1), arpa() * 6, .8 + arpa() * .5]));
  else kopioi(ristikko(1, .5, 2), lehtiMat(heinatupas(tupas, 24), .35), arvoPaikat(140, 27, 20, 1.2, 14, (x, z) => vapaa(x, z) && laikku(x, z, 4) > .52, (x, z, y) => [x, y - .02, z, .3 + arpa() * .5, arpa() * 6, 1.1]));
  if (asfaltti) rakennaAsfalttialue(); if (nurmi) rakennaKentta();
  if (asfaltti || kuoppa) rakennaEsteet(asfaltti);
  rakennaLaidat(nurmi || meri);
  rakennaLava(13.4, false); rakennaTeltat(); rakennaKatsomo(); rakennaAsuntoautot();
}
/** Rengaspinot tai olkipaalit mutkien ulkoreunalla. Paikka hylätään, jos se on liian lähellä mitä tahansa radan osaa. */
function rakennaEsteet(renkaat) {
  const P = []; for (let i = 0; i < N; i += renkaat ? 6 : 11) { const k = KAAR[i]; if (Math.abs(k) < .22) continue; const u = -Math.sign(k), e = PUOLI + (renkaat ? .5 : .62), x = RATA[i][0] - TAN[i][1] * u * e, z = RATA[i][1] + TAN[i][0] * u * e; if (radasta(x, z) < e - .06 || !renkaat && [-1, 1].some(p => radasta(x + TAN[i][0] * .5 * p, z + TAN[i][1] * .5 * p) < PUOLI + .36) || P.some(p => Math.hypot(p[0] - x, p[2] - z) < (renkaat ? .56 : 1.02))) continue; P.push([x, 0, z, 1, -Math.atan2(TAN[i][1], TAN[i][0])]); }
  if (renkaat) { const g = new THREE.TorusGeometry(.185, .085, 8, 18); g.rotateX(Math.PI / 2); for (const [y, v] of [[.06, '#1d1d1e'], [.22, '#f1ede4'], [.38, '#1d1d1e']]) kopioi(g, mat(v, .85), P.map(([x, , z]) => [x, y, z, 1, 0]), true); }
  else { const t = piirros(128, 64, (g, w, h) => { g.fillStyle = '#c9a75a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.strokeStyle = `hsl(${38 + arpa() * 12},${40 + arpa() * 20}%,${34 + arpa() * 38}%)`; const x = arpa() * w, y = arpa() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 + arpa() * 12, y + (arpa() - .5) * 5); g.stroke(); } g.fillStyle = 'rgba(70,50,20,.6)'; g.fillRect(30, 0, 2, h); g.fillRect(96, 0, 2, h); }); kopioi(LAATIKKO(.9, .38, .44), mat('#fff', 1, { map: t }), P.map(([x, , z, s, r]) => [x, .17, z, s, r + (arpa() - .5) * .12]), true); }
}
/** Mainoslaidat takasuoralla ja päädyissä. Jokainen laita seisoo omalla kohdallaan maaston päällä. */
function rakennaLaidat(vainTaka) {
  const W = 3.1, xr = Math.max(...RATA.map(q => Math.abs(q[0]))) + PUOLI + 1.5, zr = Math.max(...RATA.map(q => -q[1])) + PUOLI + 1.1, paikat = [], n = Math.floor(xr * 2 / W);
  for (let i = 0; i < n; i++) paikat.push([(i - (n - 1) / 2) * W, -zr, 0]); if (!vainTaka) for (const u of [-1, 1]) for (let i = 0; i < 5; i++) paikat.push([u * xr, (i - 2.4) * W, -u * Math.PI / 2]);
  const V = mainokset().map(q => new THREE.MeshStandardMaterial({ roughness: .85, map: piirros(512, 128, (g, w, h) => { piirraMainos(g, 0, 0, w, h, q); const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,.08)'); l.addColorStop(1, 'rgba(40,25,10,.2)'); g.fillStyle = l; g.fillRect(0, 0, w, h); }) }));
  const T = []; V.forEach((m, k) => { const L = paikat.filter((_, i) => i % 8 === k).map(([x, z, r]) => { const c = Math.cos(r) * W / 2, s = Math.sin(r) * W / 2, y = Math.max(maastonKorkeus(x - c, z + s), maastonKorkeus(x, z), maastonKorkeus(x + c, z - s)); for (const u of [-1, 1]) T.push([x + c * u * .97 - Math.sin(r) * .04, y + .3, z - s * u * .97 - Math.cos(r) * .04, 1]); return [x, y + .42, z, 1, r]; }); kopioi(new THREE.PlaneGeometry(W - .06, .74), m, L); kopioi(LAATIKKO(W - .02, .78, .02).translate(0, 0, -.018), mat('#5c5f63', .8), L, true); });
  kopioi(LAATIKKO(.05, 1.3, .05), mat('#8a8d90', .5, { metalness: .4 }), T);
  // Isot taulut tolppien päässä laitojen takana
  const z = -zr - .9, puu = mat('#7a6247', .9); [-7.6, 7.6].forEach((x, n) => { const y = Math.max(maastonKorkeus(x - 2.4, z), maastonKorkeus(x + 2.4, z)); lisaa(new THREE.PlaneGeometry(5.6, 2.1), mat('#fff', .85, { map: tauluKuva(n) }), x, y + 2.25, z + .06); lisaa(LAATIKKO(5.7, 2.2, .08), puu, x, y + 2.25, z).castShadow = true; for (const u of [-2.3, 0, 2.3]) lisaa(LAATIKKO(.14, 3.4, .14), puu, x + u, y + 1.4, z - .1); });
}
/** Asuntoautot varikon takana. */
function rakennaAsuntoautot() {
  const L = [[-17, .06], [-9.6, -.04], [-2.2, .03], [9, -.05]].map(([x, r]) => [x, maastonKorkeus(x, 19.6) + .02, 19.6, 1, r + Math.PI]), osa = (w, h, d, x, y, z, m) => kopioi(LAATIKKO(w, h, d).translate(x, y, z), m, L), valk = mat('#ece8df', .5), lasi = mat('#1c232b', .15, { envMapIntensity: 1 });
  osa(4.6, 2.2, 2.2, .5, 1.65, 0, valk); osa(1.7, 1.15, 2.1, -2.5, 1.1, 0, valk); osa(1.3, .85, 2, -2.1, 2.05, 0, lasi); osa(1.6, .5, 2.2, -2.2, 2.72, 0, valk); osa(4.62, .16, 2.22, .5, 1.35, 0, mat('#2c5f94', .5)); osa(4.62, .07, 2.22, .5, 1.17, 0, mat('#c8321f', .5));
  for (const x of [-.6, 1.6]) osa(.95, .6, 2.24, x, 2.05, 0, lasi); osa(.75, 1.8, 2.23, .55, 1.5, 0, mat('#d8d2c6', .6)); osa(5.6, .3, 1.9, 0, .5, 0, mat('#2b2e31', .8));
  const p = new THREE.CylinderGeometry(.36, .36, .24, 18); p.rotateX(Math.PI / 2); for (const x of [-2.35, 1.6]) for (const z of [-.95, .95]) kopioi(p.clone().translate(x, .36, z), mat('#1b1b1c', .9), L);
}
/** Pieni katsomo ja yleisö lavan oikealla puolella. */
function rakennaKatsomo() {
  const x0 = 14.8, z0 = 14.6, y0 = maastonKorkeus(x0, z0), teras = mat('#aeb4b8', .4, { metalness: .5 }), P = [], V = ['#1f5fae', '#c8321f', '#f2c230', '#2d2a28', '#e9e4da', '#3f7a4d', '#7a4a8a'].map(c => new THREE.Color(c));
  for (let r = 0; r < 4; r++) { lisaa(LAATIKKO(6, .06, .42), teras, x0, y0 + .42 + r * .38, z0 + r * .72).castShadow = true; lisaa(LAATIKKO(6, .05, .34), teras, x0, y0 + .08 + r * .38, z0 + r * .72 - .36); for (const u of [-2.9, 0, 2.9]) lisaa(LAATIKKO(.06, .42 + r * .38, .06), teras, x0 + u, y0 + .2 + r * .19, z0 + r * .72); for (let i = 0; i < 9; i++) if (arpa() < .62) P.push([x0 - 2.6 + i * .65 + (arpa() - .5) * .15, y0 + .45 + r * .38, z0 + r * .72, .9 + arpa() * .15, (arpa() - .5) * .6]); }
  const vartalo = new THREE.CapsuleGeometry(.17, .34, 3, 8), jalat = LAATIKKO(.3, .4, .16), paa = new THREE.SphereGeometry(.11, 10, 8); vartalo.translate(0, .33, 0); jalat.translate(0, -.2, -.3); paa.translate(0, .8, 0);
  const o = kopioi(vartalo, mat('#fff', .9), P, true); P.forEach((_, i) => o.setColorAt(i, V[arpa() * V.length | 0])); kopioi(jalat, mat('#2a3142', .9), P); kopioi(paa, mat('#dcaa88', .8), P);
}
/** Varikkoteltat lavan vieressä. */
function rakennaTeltat() {
  const jalka = mat('#c9cdd0', .4, { metalness: .5 }); [[-14.2, '#1f5fae'], [-10.2, '#f2efe8'], [10.2, '#c8321f'], [-18.4, '#c8321f']].forEach(([x, v]) => { const z = 15.2, y = maastonKorkeus(x, z), k = new THREE.ConeGeometry(2.3, .8, 4, 1); k.rotateY(Math.PI / 4); const m = mat(v, .85, { side: THREE.DoubleSide, flatShading: true }); lisaa(k, m, x, y + 2.65, z); lisaa(LAATIKKO(3.26, .26, 3.26), m, x, y + 2.14, z); for (const a of [-1.55, 1.55]) for (const b of [-1.55, 1.55]) lisaa(LAATIKKO(.05, 2.2, .05), jalka, x + a, y + 1.08, z + b); lisaa(LAATIKKO(2.2, .05, .75), mat('#d9dcdf', .5), x, y + .74, z - .6); lisaa(LAATIKKO(.5, .3, .35), mat(v === '#f2efe8' ? '#22262b' : '#f2c230', .5), x - .5, y + .92, z - .6); });
}
const aallot = () => { const t = normaalit(kohina(256, 8, 4, 4).map(v => v * 1), 256, 5); t.repeat.set(70, 28); return t; };
/** Satama: kontit, nosturi ja meri. Lentokenttä: hallit, tuulipussi ja kiitotien merkinnät. */
function rakennaAsfalttialue() {
  const maali = mat('#e9e7df', .8), raita = (x, z, w, h) => { const o = lisaa(new THREE.PlaneGeometry(w, h), maali, x, -.012, z); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; };
  const kohde = (geo, m, x, y, z) => { const o = lisaa(geo, m, x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  if (RATATIETO.id === 'satama') {
    const meri = lisaa(new THREE.PlaneGeometry(280, 110), mat('#27566e', .16, { metalness: .1, envMapIntensity: 1.1, normalMap: aallot() }), 0, -.3, -73.2); meri.rotation.x = -Math.PI / 2; lisaa(LAATIKKO(180, .8, .5), mat('#8f8f8a', .9), 0, -.25, -17.8);
    const varit = ['#a8432f', '#2d6a8f', '#3f7a4d', '#c48a2a', '#6b6f75'].map(c => { const t = piirros(256, 64, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x + 4, 0, 2, h); } }); return mat('#fff', .6, { map: t }); });
    for (let i = 0; i < 14; i++) { const x = -26 + i % 7 * 8.6 + (i > 6 ? .6 : 0); if (i < 7 || arpa() > .35) kohde(LAATIKKO(6.1, 2.6, 2.44), varit[(i * 3 + (i > 6)) % 5], x, i < 7 ? 1.3 : 3.9, -15.6); }
    for (const z of [-8, -1, 6]) for (const u of [-1, 1]) kohde(LAATIKKO(2.44, 2.6, 6.1), varit[Math.floor(arpa() * 5)], u * 25.5, 1.3, z);
    const teras = mat('#c8321f', .5, { metalness: .3 }); for (const u of [-3, 3]) for (const z of [-19.5, -23.5]) lisaa(LAATIKKO(.5, 13, .5), teras, 12 + u, 6.5, z); lisaa(LAATIKKO(1, 1, 24), teras, 12, 13.2, -25); lisaa(LAATIKKO(7, .6, .6), teras, 12, 11.4, -19.5); lisaa(LAATIKKO(2.4, 2, 2), mat('#e9e7df', .5), 12, 12, -20);
  } else {
    const halli = piirros(256, 128, (g, w, h) => { g.fillStyle = '#b9c0c5'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 3, h); } });
    for (const x of [-17, 0, 17]) { const o = kohde(new THREE.CylinderGeometry(6, 6, 9, 28, 1, false, 0, Math.PI), mat('#fff', .5, { map: halli, metalness: .3, side: THREE.DoubleSide }), x, 0, -21.5); o.rotation.set(Math.PI / 2, 0, 0); o.rotation.order = 'YXZ'; o.rotation.set(0, Math.PI / 2, Math.PI / 2); lisaa(LAATIKKO(7, 3.6, .1), mat('#51606c', .6), x, 1.8, -16.95); lisaa(LAATIKKO(.1, 3.6, .12), mat('#2b3036'), x, 1.8, -16.9); }
    lisaa(new THREE.CylinderGeometry(.06, .08, 6, 8), mat('#e9e7df'), 25, 3, -8); const p = lisaa(new THREE.CylinderGeometry(.18, .42, 2.2, 12, 1, true), mat('#ef7a1a', .8, { side: THREE.DoubleSide }), 26.2, 5.7, -8); p.rotation.z = Math.PI / 2 - .2;
    for (let i = 0; i < 8; i++) raita(-14 + i * 4, -13.6, 2.4, .35); for (const u of [-1, 1]) for (let i = 0; i < 5; i++) raita(u * 25, -4 + i * 1.6, 4, .7);
    const valot = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.6, 3.4) }), 24), M = new THREE.Matrix4(); for (let i = 0; i < 24; i++) valot.setMatrixAt(i, M.makeTranslation(-28 + i % 12 * 5.1, .06, i < 12 ? -14.6 : 16.6)); maa.add(valot);
  }
}
/** Tekonurmikentän viivat, maalit ja valopylväät. */
function rakennaKentta() {
  const maali = mat('#f4f4ee', .9), viiva = (x, z, w, h) => { const o = lisaa(new THREE.PlaneGeometry(w, h), maali, x, -.011, z); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; }, putki = mat('#f7f7f4', .4);
  for (const u of [-1, 1]) { viiva(0, u * 12.6, 43, .1); viiva(u * 21.5, 0, .1, 25.2); viiva(u * 19.5, 0, .1, 9); for (const z of [-4.5, 4.5]) viiva(u * 20.5, z, 2, .1); } viiva(0, 0, .1, 25.2); const k = lisaa(new THREE.RingGeometry(3.4, 3.5, 48), maali, 0, -.011, 0); k.rotation.x = -Math.PI / 2;
  for (const u of [-1, 1]) { for (const z of [-1.8, 1.8]) lisaa(new THREE.CylinderGeometry(.05, .05, 2, 10), putki, u * 21.9, 1, z); lisaa(LAATIKKO(.1, .1, 3.7), putki, u * 21.9, 2, 0); lisaa(new THREE.PlaneGeometry(3.6, 2), mat('#ffffff', 1, { transparent: true, opacity: .22, side: THREE.DoubleSide }), u * 22.7, 1, 0).rotation.y = Math.PI / 2; }
  for (const x of [-22, 22]) for (const z of [-14.2, 14.2]) { lisaa(new THREE.CylinderGeometry(.09, .14, 8, 10), mat('#8f979d', .5, { metalness: .5 }), x, 4, z); lisaa(LAATIKKO(1.8, .7, .2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 2.9) }), x, 8.1, z - Math.sign(z) * .1); }
}
/** Ajoura, reunat, rampit, maaliviiva ja portti nykyiselle radalle. */
function rakennaRata() {
  const pinta = RATATIETO.pinta, lumi = pinta === 'lumi', sora = pinta === 'sora', savi = pinta === 'savi', nurmi = pinta === 'nurmi', asfaltti = pinta === 'asfaltti', tie = RATATIETO.tyyppi === 'rata';
  const nauha = (a, b, y, material, i0 = 0, i1 = N, siirto) => {
    const P = [], U = [], I = [];
    for (let k = i0; k <= i1; k++) { const i = mod(k), [x, z] = RATA[i], [tx, tz] = TAN[i]; for (const e of [a, b]) { const o = siirto ? rajaa(e + siirto[i], -PUOLI, PUOLI) : e; P.push(x - tz * o, KORK[i] + y, z + tx * o); U.push(k * DS * 2.5, e * 2.5); } if (k < i1) { const q = (k - i0) * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const o = lisaa(g, material); material.side = THREE.DoubleSide; o.receiveShadow = true; return o;
  };
  const matto = pinta === 'matto';
  if (matto) lisaa(LAATIKKO(27.2, .02, 17), huopaMat({ sali: '#8c2f24', sprintti: '#23406e' }[RATATIETO.id] ?? '#17605c', 30, 19), 0, -.012, 0).receiveShadow = true;
  if (savi) { const m = maaMat('savimuru', 1, { vertexColors: false }); for (const t of [m.map, m.normalMap]) t.repeat.set(19.4, 12.1); lisaa(LAATIKKO(27.2, .02, 17), m, 0, -.012, 0).receiveShadow = true; }
  // Ajolinja kulkee mutkissa sisäreunan kautta. Siinä pinta on kulunut, reunoilla on irtonaista ainesta.
  const linja = RATA.map((_, i) => { let q = 0; for (let k = -14; k <= 14; k += 2) q += KAAR[mod(i + k)]; return rajaa(q / 15 * 1.15, -.4, .4) * PUOLI; });
  const ajopinta = (material, ura, irto, sini = 0) => {
    const M = Math.max(12, Math.round(PUOLI * 2 / .19)), P = [], U = [], C = [], I = [];
    for (let k = 0; k <= N; k++) { const i = mod(k), [x, z] = RATA[i], [tx, tz] = TAN[i]; for (let j = 0; j <= M; j++) { const o = (j / M * 2 - 1) * PUOLI, px = x - tz * o, pz = z + tx * o, t = (o - linja[i]) / (PUOLI * .4), l = Math.exp(-t * t), r = Math.exp(-(((Math.abs(o - linja[i]) - .15) / .09) ** 2)) * l, v = laikku(px, pz, 3.5) - .5, s = (1 + v * .34) * (1 - ura * l * (.75 + laikku(k * .02, o * 4, 1) * .5) - ura * .35 * r) * (1 + irto * pehmea(.62, 1, Math.abs(o) / PUOLI)); P.push(px, KORK[i] + .003, pz); U.push(k * DS, o); C.push(s * (1 - sini * l), s * (1 - sini * .4 * l), s); if (j && k < N) { const q = k * (M + 1) + j; I.push(q - 1, q, q + M, q, q + M + 1, q + M); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = lisaa(g, material); o.receiveShadow = true; o.name = 'ajopinta';
  };
  if (matto) nauha(-PUOLI, PUOLI, .003, huopaMat('#4b4d51', .45, .45));
  else if (RATATIETO.id === 'jaa') ajopinta(maaMat('jaa', .3, { envMapIntensity: .75 }), .1, .34, .06);
  else ajopinta(maaMat({ lumi: 'polku', nurmi: 'tekonurmi', savi: 'savi', asfaltti: 'asfaltti' }[pinta] ?? (RATATIETO.id === 'metsa' ? 'multa' : 'sora'), savi ? .66 : asfaltti ? .86 : 1, { envMapIntensity: savi ? .55 : .3 }), { lumi: .13, nurmi: .2, savi: .34, asfaltti: .36 }[pinta] ?? .3, { lumi: .1, nurmi: .06, asfaltti: .1 }[pinta] ?? .22, lumi ? .05 : 0);
  if (tie || savi || sora && RATATIETO.id !== 'metsa') { // punavalkoiset reunakivet mutkien sisäreunaan
    const kivi = piirros(64, 8, g => { g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#c8321f'; g.fillRect(0, 0, 32, 8); }, [.7, 1]);
    for (let i = 0; i < N; i++) { const m = Math.sign(KAAR[i]); if (Math.abs(KAAR[i]) < .1 || Math.abs(KAAR[mod(i - 1)]) >= .1 && Math.sign(KAAR[mod(i - 1)]) === m) continue; let j = i; while (j < i + N && Math.abs(KAAR[mod(j)]) >= .1 && Math.sign(KAAR[mod(j)]) === m) j++; nauha(m * (PUOLI - .24), m * (PUOLI - .02), .0075, mat(tie ? '#fff' : '#d9cdbd', .7, { map: kivi }), i, j); }
  }
  if (matto || asfaltti) {
    for (const u of [-1, 1]) nauha(u * (PUOLI - .16), u * (PUOLI - .11), .006, mat('#f3efe6', .7));
    // Renkaista tummunut ajolinja ja varjo putkien juuressa
    const tumma = piirros(128, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h * 2 - 1, i = (y * w + x) * 4; d.data[i + 3] = 255 * Math.max(0, .34 * Math.exp(-((t / .42) ** 2)) * (.8 + .2 * Math.sin(y * .9) * Math.sin(y * .37)) * (.93 + arpa() * .1)); } g.putImageData(d, 0, 0); }, [.4, 1 / (PUOLI * 5)]);
    if (matto) { tumma.offset.y = .5; tumma.wrapT = THREE.ClampToEdgeWrapping; const o = nauha(-PUOLI, PUOLI, .0045, new THREE.MeshBasicMaterial({ map: tumma, transparent: true, depthWrite: false }), 0, N, linja); o.renderOrder = -1; }
    const juuri = varjostin(); for (const u of [-1, 1]) { const v = nauha(u * (PUOLI - .1), u * PUOLI, .0055, juuri), q = v.geometry.attributes.uv; for (let i = 0; i < q.count; i++) q.setY(i, i % 2 ? 0 : 1); v.renderOrder = -1; }
  }
  // Ramppien kyljet
  { const P = [], I = []; for (const u of [-1, 1]) for (let i = 0; i < N; i++) { const j = mod(i + 1); if (KORK[i] + KORK[j] < .002) continue; const q = P.length / 3; for (const k of [i, j]) { const x = RATA[k][0] - TAN[k][1] * PUOLI * u, z = RATA[k][1] + TAN[k][0] * PUOLI * u; P.push(x, -.02, z, x, KORK[k] + .003, z); } I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); if (P.length) lisaa(g, mat({ lumi: '#e4edf3', sora: '#6d5642', savi: '#7d4a31', nurmi: '#3f6f2e' }[pinta] ?? '#b9854b', .9, { side: THREE.DoubleSide })); }
  for (const [x, z, n] of RATATIETO.hypyt ?? []) { const a = lahin(x, z) + Math.round(n / DS); nauha(-PUOLI + .16, PUOLI - .16, .007, mat(lumi ? '#2f6fb0' : '#f2c230', .8), a - 1, a); if (!matto && !lumi) nauha(-PUOLI + .1, PUOLI - .1, .007, mat('#efe9dc', .85), a - Math.round(n / DS), a - Math.round(n / DS) + 1); }
  // Maaliviiva ja ajanottoportti
  const m = new THREE.Group(); m.position.set(RATA[0][0], KORK[0], RATA[0][1]); m.rotation.y = -Math.atan2(TAN[0][1], TAN[0][0]); maa.add(m);
  const ruutu = piirros(256, 32, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); } });
  const ml = lisaa(new THREE.PlaneGeometry(PUOLI * 2 - .3, .3), mat('#fff', .8, { map: ruutu }), 0, .009, 0, m); ml.rotation.set(-Math.PI / 2, 0, Math.PI / 2); ml.receiveShadow = true;
  const portti = mat('#1d1714', .5); for (const u of [-1, 1]) lisaa(LAATIKKO(.06, 1.2, .06), portti, 0, .6, u * (PUOLI + .14), m).castShadow = true;
  lisaa(LAATIKKO(.06, .24, PUOLI * 2 + .34), portti, 0, 1.2, 0, m);
  const kyltti = piirros(1024, 96, (g, w, h) => { g.fillStyle = '#c8321f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 78px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LÄHTÖ JA MAALI', w / 2, h / 2 + 5); });
  for (const u of [-1, 1]) lisaa(new THREE.PlaneGeometry(PUOLI * 2 + .3, .22), new THREE.MeshStandardMaterial({ map: kyltti }), u * .032, 1.2, 0, m).rotation.y = u * Math.PI / 2;
  // Reunat: matolla väriputki, soralla salaojaputki, lumella penkka ja aurauskepit
  const vari = lumi ? ['#f3f8fb', '#f3f8fb', '#e6eff5'] : sora || savi ? ['#26231f', '#e0b325', '#26231f'] : nurmi ? ['#f4f0e8', '#1f5fae', '#26231f'] : ['#f4f0e8', RATATIETO.id === 'sali' ? '#c8321f' : '#d2401f', '#43464b'];
  const [valk, pun, panta] = vari.map(c => new THREE.Color(c)), Sg = lumi ? 10 : LAATU.tarkka ? 16 : 8, rx = lumi ? .2 : .045, ry = lumi ? .15 : .045, kesk = lumi ? .1 : 0;
  for (const u of [-1, 1]) {
    const P = [], V = [], Nn = [], I = [], Up = []; let ed = null, rengas = 0;
    const lisaaRengas = (i, v, sk = 1) => { const [x, z] = RATA[i], nx = -TAN[i][1] * u, nz = TAN[i][0] * u, mu = lumi ? 1 + .22 * Math.sin(i * .7) * Math.sin(i * .23 + u) * Math.min(1, i / 20, (N - i) / 20) : 1; for (let k = 0; k <= Sg; k++) { const a = k / Sg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(x + nx * (PUOLI + kesk + c * rx * sk), KORK[i] + (lumi ? 0 : .042) + s * ry * mu * sk, z + nz * (PUOLI + kesk + c * rx * sk)); Nn.push(nx * c, s, nz * c); V.push(v.r, v.g, v.b); Up.push((i || (P.length > Sg * 12 ? N : 0)) * DS / .034, k / Sg); } return rengas++; };
    for (let k = 0; k < N; k++) {
      const v = k % 12 === 0 ? panta : Math.floor(k / 12) % 4 === 0 ? pun : valk, sk = v === panta && !lumi ? 1.07 : 1, a = ed && ed.v === v ? ed.r : lisaaRengas(k, v, sk), b = lisaaRengas(mod(k + 1), v, sk); ed = { v, r: b };
      for (let q = 0; q < Sg; q++) { const A = a * (Sg + 1) + q, Bb = b * (Sg + 1) + q; u < 0 ? I.push(A, A + 1, Bb, A + 1, Bb + 1, Bb) : I.push(A, Bb, A + 1, A + 1, Bb, Bb + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Up, 2)); g.setIndex(I);
    const o = lisaa(g, mat('#fff', lumi ? .9 : sora || savi ? .6 : .26, { vertexColors: true, envMapIntensity: matto ? .9 : .55, ...(sora || savi || nurmi ? { map: piirros(32, 4, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#5a5a5a'); l.addColorStop(.3, '#ffffff'); l.addColorStop(.7, '#f4f4f4'); l.addColorStop(1, '#5a5a5a'); g.fillStyle = l; g.fillRect(0, 0, w, h); }, [1, 1]) } : {}) })); o.castShadow = o.receiveShadow = true;
  }
  if (lumi) { const kpl = Math.floor(N / 28), k = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, .7, 6), mat('#e8641b', .6), kpl * 2), M = new THREE.Matrix4(); let n = 0; for (let q = 0; q < kpl; q++) for (const u of [-1, 1]) { const i = q * 28; k.setMatrixAt(n++, M.makeTranslation(RATA[i][0] - TAN[i][1] * u * (PUOLI + .16), .38, RATA[i][1] + TAN[i][0] * u * (PUOLI + .16))); } k.castShadow = true; maa.add(k); }
}
/** Purkaa vanhan radan ja rakentaa valitun. */
function rakennaMaailma(nro) {
  maa.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.normalMap?.dispose(); for (const k of m.userData.kuvat ?? []) k.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); }); S.remove(maa); maa = new THREE.Group(); S.add(maa); siemen = 7;
  asetaRata(nro); const ulko = !['matto', 'savi'].includes(RATATIETO.pinta), lumi = RATATIETO.pinta === 'lumi';
  S.fog = ulko ? new THREE.Fog(lumi ? '#e6dcd8' : '#d3dfe4', 24, 130) : null; maastonKorkeus = () => 0;
  taivasValo.color.set(lumi ? '#dbe9fb' : '#fff6e6'); taivasValo.groundColor.set(lumi ? '#a9bccb' : '#8a6a4c'); taivasValo.intensity = lumi ? .7 : .8;
  aur.color.set(lumi ? '#ffdcb8' : '#fff0d8'); aur.intensity = lumi ? 2.3 : 2.9; R.toneMappingExposure = lumi ? 1.1 : 1.02; AURINKO.set(...(lumi ? [-7, 6, 6] : ulko ? [-6, 8.5, 5.5] : [-4, 11, 5]));
  if (!ulko) { taivasValo.color.set('#f4f6ff'); taivasValo.groundColor.set('#6d6a66'); taivasValo.intensity = 1.5; aur.color.set('#fff6ea'); aur.intensity = 2.2; R.toneMappingExposure = 1.12; }
  ulko ? rakennaUlko() : RATATIETO.id === 'sali' ? rakennaSali() : rakennaHalli(); rakennaRata(); jaljet.nollaa(); hiutaleet.visible = lumi; kuvaaHeijastus();
}
/* Pehmeä kosketusvarjo pyörien ja pohjan alla. Se kiinnittää auton pintaan myös vastavalossa. */
const kosketusvarjo = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d');
  const laikka = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.45, `rgba(0,0,0,${a * .7})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const px = x => 64 + x * 250, py = z => 48 + z * 250; laikka(64, 48, 52, 26, .4); for (const x of [.15, -.135]) for (const u of [-1, 1]) laikka(px(x), py(u * .107), 13, 11, .9);
  return { muoto: new THREE.PlaneGeometry(128 / 250, 96 / 250), pinta: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
})();
function asetaAuto(m, a, dt) {
  m.kaikki.position.set(a.x, a.y + .004, a.z); m.kaikki.rotation.set(a.kall, -a.psi, a.nokka);
  if (m.varjo) m.varjo.visible = !a.ilmassa;
  if (a.isku) { m.jousiV -= a.isku * .55; a.isku = 0; }
  m.jousiV += (-m.jousi * 900 - m.jousiV * 26) * dt; m.jousi = rajaa(m.jousi + m.jousiV * dt, -.014, .014);
  m.kori.position.y = m.jousi + (a.ilmassa ? .006 : 0);
  const k = a.M.painop / .045 * (a.M.pehmea ?? 1); m.kori.rotation.x = rajaa(-a.ay * .0052 * k, -.13, .13); m.kori.rotation.z = rajaa(a.ax * .0042 * k, -.08, .08);
  for (const p of m.pyorat) { p.pyora.rotation.z = -a.pyora; if (p.etu) p.napa.rotation.y = -a.kulma; }
}

/* Pöly, sora ja lumi renkaista sekä lumisade */
const hiukkaset = (() => {
  const n = 420, P = new Float32Array(n * 3).fill(-50), V = new Float32Array(n * 3), K2 = new Float32Array(n * 2), nop = new Float32Array(n * 3), ika = new Float32Array(n).fill(9), kesto = new Float32Array(n).fill(1); let seur = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('vari', new THREE.BufferAttribute(V, 3)); g.setAttribute('koko', new THREE.BufferAttribute(K2, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { kork: { value: 700 } }, vertexShader: 'attribute vec3 vari;attribute vec2 koko;varying vec3 c;varying float a;uniform float kork;void main(){c=vari;a=koko.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=koko.x*kork/max(.05,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*smoothstep(1.,.2,d));}' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; S.add(o);
  return {
    heita(x, y, z, vx, vy, vz, vari, koko, aika) { const i = seur; seur = (seur + 1) % n; P.set([x, y, z], i * 3); nop.set([vx, vy, vz], i * 3); V.set([vari.r, vari.g, vari.b], i * 3); K2[i * 2] = koko; ika[i] = 0; kesto[i] = aika; },
    paivita(dt) { for (let i = 0; i < n; i++) { if (ika[i] > kesto[i]) { K2[i * 2 + 1] = 0; continue; } ika[i] += dt; const f = ika[i] / kesto[i]; nop[i * 3 + 1] -= 5 * dt; for (let k = 0; k < 3; k++) { nop[i * 3 + k] *= 1 - 1.5 * dt; P[i * 3 + k] += nop[i * 3 + k] * dt; } if (P[i * 3 + 1] < .01) { P[i * 3 + 1] = .01; nop[i * 3 + 1] = 0; } K2[i * 2] *= 1 + 1.4 * dt; K2[i * 2 + 1] = .7 * (1 - f); } for (const k in g.attributes) g.attributes[k].needsUpdate = true; m.uniforms.kork.value = R.domElement.height * .9; }
  };
})();
const PURSKE = { sora: new THREE.Color('#b59a78'), lumi: new THREE.Color('#ffffff'), savi: new THREE.Color('#9a5c3c'), nurmi: new THREE.Color('#4d7a35') };
function pollyta(a, dt) {
  const v = PURSKE[RATATIETO.pinta]; if (!v || a.ilmassa) return; const maara = (a.sutii * 1.2 + a.luisto * .9 + Math.abs(a.v) * .035) * dt * (RATATIETO.pinta === 'savi' || RATATIETO.pinta === 'nurmi' ? 18 : 55), c = Math.cos(a.psi), s = Math.sin(a.psi);
  for (let k = maara + Math.random(); k >= 1; k--) { const u = (Math.random() < .5 ? 1 : -1) * a.M.raide; hiukkaset.heita(a.x - c * .16 - s * u, a.y + .015, a.z - s * .16 + c * u, -c * (.4 + a.sutii * 2) + a.v * c * .25 + (Math.random() - .5) * .7, .5 + Math.random() * (.7 + a.sutii), -s * (.4 + a.sutii * 2) + a.v * s * .25 + (Math.random() - .5) * .7, v, .02 + Math.random() * .035, .35 + Math.random() * .4); }
}
/** Renkaanjäljet: rengaspuskuri lyhyitä nelikulmioita. */
const jaljet = (() => {
  const n = 1400, P = new Float32Array(n * 12), I = []; for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), o = new THREE.Mesh(g, m); o.frustumCulled = false; S.add(o); let k = 0;
  return {
    nollaa() { P.fill(0); g.attributes.position.needsUpdate = true; k = 0; m.color.set({ sora: '#4d3a29', lumi: '#8fa9bd', savi: '#4a2817', nurmi: '#2f4d22' }[RATATIETO.pinta] ?? '#15120f'); m.opacity = ['matto', 'asfaltti'].includes(RATATIETO.pinta) ? .35 : .4; },
    piirra(malli, a) {
      const nyt = []; const c = Math.cos(a.psi), s = Math.sin(a.psi), aina = ['sora', 'lumi', 'savi'].includes(RATATIETO.pinta);
      if (!a.ilmassa && (aina ? Math.abs(a.v) > .4 : a.luisto > .25 || a.sutii > .2)) for (const u of [-a.M.raide, a.M.raide]) { const x = a.x - c * a.M.taka - s * u, z = a.z - s * a.M.taka + c * u, l = a.M.rengas * .4; nyt.push([x - s * l, z + c * l, x + s * l, z - c * l]); }
      const ed = malli.jalki; if (ed && nyt.length) { if (Math.hypot(ed.p[0][0] - nyt[0][0], ed.p[0][1] - nyt[0][1]) < .07) return; if (ed.p.length) nyt.forEach((q, j) => { const e = ed.p[j]; P.set([e[0], ed.y, e[1], e[2], ed.y, e[3], q[0], a.y + .008, q[1], q[2], a.y + .008, q[3]], k * 12); k = (k + 1) % n; }); g.attributes.position.needsUpdate = true; }
      malli.jalki = nyt.length ? { p: nyt, y: a.y + .008 } : null;
    }
  };
})();
const hiutaleet = (() => {
  const n = 700, P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = Math.random() * 12;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: .035, transparent: true, opacity: .85, depthWrite: false })); o.frustumCulled = false; S.add(o);
  o.userData.sada = (dt, t) => { const c = K.position; for (let i = 0; i < n; i++) { P[i * 3 + 1] -= dt * (.6 + (i % 7) * .08); P[i * 3] += dt * .25 * Math.sin(t + i); for (let k = 0; k < 3; k++) { const m = c.getComponent(k) - 6; P[i * 3 + k] = m + ((P[i * 3 + k] - m) % 12 + 12) % 12; } } g.attributes.position.needsUpdate = true; };
  return o;
})();
