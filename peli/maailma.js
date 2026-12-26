'use strict';
/* Kaikki, mikä näkyy: valot, sali, metsä, ajoura, autot, pöly ja lumisade. */
const R = new THREE.WebGLRenderer({ canvas: $('kuva'), antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const S = new THREE.Scene(); S.background = new THREE.Color('#e9dcc4');
const K = new THREE.PerspectiveCamera(55, 1, .04, 170);
const taivasValo = new THREE.HemisphereLight('#fff6e6', '#8a6a4c', .9); S.add(taivasValo);
const aur = new THREE.DirectionalLight('#fff1da', 2.3); aur.castShadow = true; aur.shadow.mapSize.set(1024, 1024);
Object.assign(aur.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 26 }); aur.shadow.bias = -.0006; aur.shadow.normalBias = .01; S.add(aur, aur.target);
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
let siemen = 7; const arpa = () => (siemen = siemen * 16807 % 2147483647) / 2147483647;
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
  // Puolapuut takaseinällä
  const puu = mat('#d9a65e', .55), kuva = new THREE.InstancedMesh(LAATIKKO(1, .045, .045), puu, 14 * 12); const M = new THREE.Matrix4(); let n = 0;
  for (let i = 0; i < 12; i++) { const x = -20 + i * 1.04 + (i > 5 ? 28 : 0); for (let y = 0; y < 14; y++) kuva.setMatrixAt(n++, M.makeTranslation(x, .25 + y * .19, -14.75)); for (const u of [-.52, .52]) lisaa(LAATIKKO(.05, 2.9, .16), puu, x + u, 1.45, -14.8); }
  maa.add(kuva);
  // Lakanat
  const lakana = (teksti, tausta, vari) => piirros(1024, 160, (g, w, h) => { g.fillStyle = tausta; g.fillRect(0, 0, w, h); g.fillStyle = vari; g.font = '800 118px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(teksti, w / 2, h / 2 + 8); });
  const L = [['PIKKURATA', '#c8321f', '#fff'], ['MATTORATA 1:10', '#1d1714', '#fff'], ['PIKKURATA', '#fff', '#c8321f']];
  L.forEach((q, i) => { const m = new THREE.MeshStandardMaterial({ map: lakana(...q), roughness: .9 }); lisaa(new THREE.PlaneGeometry(6.4, 1), m, -8 + i * 8, .5, -9.1); });
  for (let x = -11.2; x < 12; x += 3.2) lisaa(LAATIKKO(.05, 1, .05), mat('#444'), x, .5, -9.14);
  const sivu = lisaa(new THREE.PlaneGeometry(6.4, 1), new THREE.MeshStandardMaterial({ map: lakana('PIKKURATA', '#c8321f', '#fff') }), 14.2, .5, 0); sivu.rotation.y = -Math.PI / 2;
  const sivu2 = lisaa(new THREE.PlaneGeometry(6.4, 1), sivu.material, -14.2, .5, 0); sivu2.rotation.y = Math.PI / 2;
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
  pelti.wrapS = THREE.RepeatWrapping;
  const sokkeli = mat('#2b3036', .8), lista = mat('#c8321f', .5), palkki = mat('#4b5159', .55, { metalness: .4 }), varjo = varjostin();
  for (const [w, x, z, k] of [[44, 0, -15, 0], [44, 0, 15, Math.PI], [30, -22, 0, Math.PI / 2], [30, 22, 0, -Math.PI / 2]]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = k; maa.add(s); const t = pelti.clone(); t.repeat.set(w / 1.6, 1); t.needsUpdate = true;
    lisaa(new THREE.PlaneGeometry(w, 7), mat('#fff', .6, { map: t, metalness: .15 }), 0, 4.5, 0, s); lisaa(LAATIKKO(w, 1.3, .1), sokkeli, 0, .65, 0, s); lisaa(LAATIKKO(w, .1, .12), lista, 0, 1.32, 0, s);
    for (let i = -w / 2; i <= w / 2; i += 5.5) lisaa(LAATIKKO(.24, 8, .3), palkki, i, 4, .1, s); const v = lisaa(new THREE.PlaneGeometry(w, .9), varjo, 0, -.012, .45, s); v.rotation.x = -Math.PI / 2; v.rotation.z = Math.PI;
    for (let i = -w / 2 + 2.75; i < w / 2; i += 11) lisaa(new THREE.PlaneGeometry(4.2, .95), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.95, 2.3) }), i, 5.9, .06, s);
  }
  // Katto: ristikot ja valaisinputket
  lisaa(new THREE.PlaneGeometry(44, 30), mat('#3a3f45', .9), 0, 8, 0).rotation.x = Math.PI / 2; const valo = new THREE.MeshBasicMaterial({ color: new THREE.Color(11, 11, 10.6) }), kotelo = mat('#d6d9dc', .5);
  for (let x = -19.25; x <= 19.5; x += 5.5) { for (const y of [7.7, 6.9]) lisaa(LAATIKKO(.14, .12, 30), palkki, x, y, 0); const n = 20, r = new THREE.InstancedMesh(LAATIKKO(.05, 1.1, .05), palkki, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < n; i++) r.setMatrixAt(i, M.compose(new THREE.Vector3(x, 7.3, -14.2 + i * 1.5), q.setFromEuler(new THREE.Euler(i % 2 ? .85 : -.85, 0, 0)), new THREE.Vector3(1, 1, 1))); maa.add(r); }
  for (let x = -16.5; x <= 17; x += 5.5) for (let z = -11; z <= 11; z += 5.5) { lisaa(LAATIKKO(.34, .09, 3.4), kotelo, x, 6.78, z); lisaa(LAATIKKO(.26, .02, 3.3), valo, x, 6.725, z); }
  // Mainoslaidat
  const laita = piirros(2048, 128, (g, w, h) => { [['#15171a', '#fffaf2', 'PIKKURATA'], ['#c8321f', '#fffaf2', { kerho: 'MATTORATA 1:10', sprintti: 'SPRINTTIKISA', savi: 'SAVIRATA' }[RATATIETO.id] ?? 'RC-KISA'], ['#15171a', '#7fd3cb', RATATIETO.nimi.toUpperCase()], ['#fffaf2', '#c8321f', 'PIKKURATA']].forEach(([t, v, s], i) => { g.fillStyle = t; g.fillRect(i * w / 4, 0, w / 4, h); g.fillStyle = v; g.font = '800 84px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, (i + .5) * w / 4, h / 2 + 5); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * w / 4 - 2, 0, 4, h); }); });
  laita.wrapS = THREE.RepeatWrapping; const runko = mat('#22262b', .6);
  for (const [w, x, z, k] of [[27.8, 0, -9, 0], [27.8, 0, 9, Math.PI], [18, -13.9, 0, Math.PI / 2], [18, 13.9, 0, -Math.PI / 2]]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = k; maa.add(s); const t = laita.clone(); t.repeat.set(w / 8.6, 1); t.needsUpdate = true;
    lisaa(new THREE.PlaneGeometry(w, .5), mat('#fff', .42, { map: t }), 0, .27, .022, s).receiveShadow = true; lisaa(LAATIKKO(w, .54, .04), runko, 0, .27, 0, s); lisaa(LAATIKKO(w, .025, .06), mat('#b9bec4', .35, { metalness: .8 }), 0, .55, 0, s); const v = lisaa(new THREE.PlaneGeometry(w, .3), varjo, 0, .001, .17, s); v.rotation.x = -Math.PI / 2; v.rotation.z = Math.PI;
  }
  // Varikkopöydät, laukut ja roskakorit takaseinällä
  for (let i = 0; i < 6; i++) { const x = -16 + i * 6.2; lisaa(LAATIKKO(2.4, .05, .8), mat('#d9dcdf', .5), x, .76, -13.6); for (const u of [-1.1, 1.1]) lisaa(LAATIKKO(.05, .76, .7), palkki, x + u, .38, -13.6); lisaa(LAATIKKO(.55, .32, .35), mat(['#1f5fae', '#22262b', '#c8321f'][i % 3], .5), x - .6, .95, -13.6); lisaa(LAATIKKO(.36, .2, .25), mat('#f2c230', .5), x + .5, .89, -13.6); }
  rakennaLava(11.4, true);
}
/** Kuljettajien lava ja kuskit. */
function rakennaLava(lz, poydat) {
  LAVAZ = lz;
  // Kuljettajien lava ja kuskit
  lisaa(LAATIKKO(13, 1.1, 1.8), mat('#8d5f31'), 0, .55, lz); lisaa(LAATIKKO(13, .06, .06), mat('#333'), 0, 2, lz - .9); for (let x = -6.4; x <= 6.5; x += 1.6) lisaa(LAATIKKO(.05, .95, .05), mat('#333'), x, 1.55, lz - .9);
  const paidat = ['#1f5fae', '#c8321f', '#f2c230', '#2d2a28'];
  [-5, -3.4, 3.2, 5].forEach((x, i) => { const v = mat(paidat[i]), h = new THREE.Group(); h.position.set(x, 1.1, lz - .2); maa.add(h);
    for (const u of [-.1, .1]) lisaa(new THREE.CapsuleGeometry(.075, .65, 3, 8), mat('#2a3550'), u, .4, 0, h);
    lisaa(new THREE.CapsuleGeometry(.19, .42, 4, 10), v, 0, 1.12, 0, h); lisaa(new THREE.SphereGeometry(.12, 14, 10), mat('#e2b08c'), 0, 1.58, 0, h); lisaa(new THREE.SphereGeometry(.126, 14, 7, 0, 7, 0, 1.4), v, 0, 1.6, 0, h);
    for (const u of [-1, 1]) { const k = lisaa(new THREE.CapsuleGeometry(.05, .36, 3, 6), v, u * .19, 1.1, -.18, h); k.rotation.set(1.15, 0, u * -.35); }
    lisaa(LAATIKKO(.15, .12, .08), mat('#111'), 0, 1.02, -.4, h); });
  if (poydat) for (const x of [-12.5, 10, 13]) { lisaa(LAATIKKO(2, .05, .8), mat('#e9e4da'), x, .75, lz + .2); for (const u of [-.9, .9]) lisaa(LAATIKKO(.05, .75, .7), mat('#777'), x + u, .37, lz + .2); lisaa(LAATIKKO(.4, .2, .25), mat(x > 11 ? '#c8321f' : '#1f5fae'), x - .4, .88, lz + .2); }
}
/** Metsä, taivas ja maasto sora- ja lumiradoille. */
function rakennaUlko() {
  const nurmi = RATATIETO.pinta === 'nurmi', asfaltti = RATATIETO.pinta === 'asfaltti';
  const lumi = RATATIETO.pinta === 'lumi', vari = lumi ? ['#6fa3d6', '#f6d9c4'] : ['#5b9bd8', '#e4eef2'];
  const t = piirros(16, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, vari[0]); l.addColorStop(.5, vari[1]); l.addColorStop(1, vari[1]); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  lisaa(new THREE.SphereGeometry(140, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false }));
  const pohja = nukka(lumi ? '#eaf1f6' : nurmi ? '#4f8a3a' : asfaltti ? '#7b7d80' : '#a08a6c', lumi ? .07 : nurmi ? .22 : asfaltti ? .16 : .3), ruoho = nukka(lumi ? '#e6eef4' : '#6d7a3c', lumi ? .08 : .35); pohja.repeat.set(70, 50); ruoho.repeat.set(150, 150);
  const l = lisaa(new THREE.PlaneGeometry(280, 280), mat('#fff', 1, { map: ruoho, envMapIntensity: .2 }), 0, -.04, 0); l.rotation.x = -Math.PI / 2;
  const k = lisaa(new THREE.PlaneGeometry(asfaltti ? 60 : nurmi ? 46 : 42, asfaltti ? 36 : nurmi ? 29 : 27), mat('#fff', 1, { map: pohja, envMapIntensity: .2 }), 0, -.015, 0); k.rotation.x = -Math.PI / 2; k.receiveShadow = true; if (asfaltti) rakennaAsfalttialue(); if (nurmi) rakennaKentta();
  // Kuuset: runko ja kolme kartiota, väri kärkeä kohti vaaleampi
  const osat = [[.16, .22, .8, .4, '#5a4330'], [0, 1.5, 2.2, 1.7, lumi ? '#6f8c86' : '#2f4a2c'], [0, 1.2, 1.9, 2.8, lumi ? '#a9c0c2' : '#38582f'], [0, .8, 1.6, 3.9, lumi ? '#e3edf1' : '#456a36']];
  const n = 150, M = new THREE.Matrix4(), q = new THREE.Quaternion(), paikat = [];
  for (let i = 0; i < n; i++) { const a = arpa() * Math.PI * 2, r = 1 + arpa() ** 1.5 * 1.1, x = Math.cos(a) * 29 * r, z = Math.sin(a) * 21 * r; if (z > 11 && Math.abs(x) < 11 || asfaltti && (Math.abs(x) < 32 && Math.abs(z) < 21 || RATATIETO.id === 'satama' && z < 0) || nurmi && Math.abs(x) < 24 && Math.abs(z) < 16) continue; paikat.push([x, z, .9 + arpa() * 1.3]); }
  for (const [r0, r1, h, y, c] of osat) { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(r0, r1, h, 9), mat(c, 1, { envMapIntensity: .25 }), paikat.length); paikat.forEach(([x, z, s], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y * s - .05, z), q, new THREE.Vector3(s, s, s)))); maa.add(m); }
  // Soraharjut tai lumikasat radan ulkopuolella
  if (!asfaltti && !nurmi) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .4, s = 1.4 + arpa() * 1.6, o = lisaa(new THREE.SphereGeometry(1, 14, 8), mat(lumi ? '#edf4f8' : '#94805f', 1, { envMapIntensity: .2 }), Math.cos(a) * 23, -.25, Math.sin(a) * 15.5); if (o.position.z > 11 && Math.abs(o.position.x) < 12) o.visible = false; o.scale.set(s * 1.7, s * .75, s); o.rotation.y = arpa() * 3; }
  // Lakanat aidassa
  const nimio = piirros(1024, 160, (g, w, h) => { g.fillStyle = '#c8321f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 118px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIKKURATA', w / 2, h / 2 + 8); });
  for (const x of [-9, 0, 9]) { lisaa(new THREE.PlaneGeometry(6.4, 1), new THREE.MeshStandardMaterial({ map: nimio, roughness: .9 }), x, .55, -12.4); for (const u of [-3.2, 3.2]) lisaa(LAATIKKO(.07, 1.2, .07), mat('#5a4330'), x + u, .55, -12.44); }
  rakennaLava(13.4, false);
}
/** Satama: kontit, nosturi ja meri. Lentokenttä: hallit, tuulipussi ja kiitotien merkinnät. */
function rakennaAsfalttialue() {
  const maali = mat('#e9e7df', .8), raita = (x, z, w, h) => { const o = lisaa(new THREE.PlaneGeometry(w, h), maali, x, -.012, z); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; };
  const kohde = (geo, m, x, y, z) => { const o = lisaa(geo, m, x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  if (RATATIETO.id === 'satama') {
    const meri = lisaa(new THREE.PlaneGeometry(280, 110), mat('#2f5f78', .18, { metalness: .2, envMapIntensity: 1 }), 0, -.03, -73.5); meri.rotation.x = -Math.PI / 2; lisaa(LAATIKKO(60, .5, .5), mat('#8f8f8a', .9), 0, .05, -18);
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
  const nauha = (a, b, y, material, i0 = 0, i1 = N) => {
    const P = [], U = [], I = [];
    for (let k = i0; k <= i1; k++) { const i = mod(k), [x, z] = RATA[i], [tx, tz] = TAN[i]; for (const o of [a, b]) { P.push(x - tz * o, KORK[i] + y, z + tx * o); U.push(k * DS * 2.5, o * 2.5); } if (k < i1) { const q = (k - i0) * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const o = lisaa(g, material); material.side = THREE.DoubleSide; o.receiveShadow = true; return o;
  };
  const matto = pinta === 'matto';
  if (matto) lisaa(LAATIKKO(27.2, .02, 17), huopaMat({ sali: '#8c2f24', sprintti: '#23406e' }[RATATIETO.id] ?? '#17605c', 30, 19), 0, -.012, 0).receiveShadow = true;
  if (savi) { const t = nukka('#7d4a31', .2); t.repeat.set(28, 18); lisaa(LAATIKKO(27.2, .02, 17), mat('#fff', .9, { map: t, envMapIntensity: .3 }), 0, -.012, 0).receiveShadow = true; }
  if (matto) nauha(-PUOLI, PUOLI, .003, huopaMat('#4b4d51', .45, .45));
  else nauha(-PUOLI, PUOLI, .003, mat('#fff', 1, { map: nukka({ lumi: '#d3dfe8', savi: '#a4623f', nurmi: '#5f9c45', asfaltti: '#4a4c50' }[pinta] ?? '#8a6f55', { lumi: .1, savi: .16, nurmi: .3, asfaltti: .22 }[pinta] ?? .32), envMapIntensity: savi ? .5 : .15, roughness: savi ? .62 : 1 }));
  if (tie) { // punavalkoiset reunakivet mutkien sisäreunaan
    const kivi = piirros(64, 8, g => { g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#c8321f'; g.fillRect(0, 0, 32, 8); }, [.7, 1]);
    for (let i = 0; i < N; i++) { const m = Math.sign(KAAR[i]); if (Math.abs(KAAR[i]) < .1 || Math.abs(KAAR[mod(i - 1)]) >= .1 && Math.sign(KAAR[mod(i - 1)]) === m) continue; let j = i; while (j < i + N && Math.abs(KAAR[mod(j)]) >= .1 && Math.sign(KAAR[mod(j)]) === m) j++; nauha(m * (PUOLI - .24), m * (PUOLI - .02), .0075, mat('#fff', .7, { map: kivi }), i, j); }
  }
  if (matto || asfaltti) {
    for (const u of [-1, 1]) nauha(u * (PUOLI - .16), u * (PUOLI - .11), .006, mat('#f3efe6', .7));
    // Renkaista tummunut ajolinja ja varjo putkien juuressa
    const tumma = piirros(128, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h * 2 - 1, i = (y * w + x) * 4; d.data[i + 3] = 255 * Math.max(0, .34 * Math.exp(-((t / .42) ** 2)) * (.8 + .2 * Math.sin(y * .9) * Math.sin(y * .37)) * (.93 + arpa() * .1)); } g.putImageData(d, 0, 0); }, [.4, 1 / (PUOLI * 5)]);
    tumma.offset.y = .5; tumma.wrapT = THREE.ClampToEdgeWrapping; const o = nauha(-PUOLI, PUOLI, .0045, new THREE.MeshBasicMaterial({ map: tumma, transparent: true, depthWrite: false })); o.renderOrder = -1;
    const juuri = varjostin(); for (const u of [-1, 1]) { const v = nauha(u * (PUOLI - .1), u * PUOLI, .0055, juuri), q = v.geometry.attributes.uv; for (let i = 0; i < q.count; i++) q.setY(i, i % 2 ? 0 : 1); v.renderOrder = -1; }
  }
  if (lumi || sora || savi) for (const u of [-1, 1]) nauha(u * .16, u * .55, .0045, mat(lumi ? '#b9cbd9' : savi ? '#6f3f28' : '#735a44', .95, { transparent: true, opacity: savi ? .22 : .45 })); // ajettu ura
  // Ramppien kyljet
  { const P = [], I = []; for (const u of [-1, 1]) for (let i = 0; i < N; i++) { const j = mod(i + 1); if (KORK[i] + KORK[j] < .002) continue; const q = P.length / 3; for (const k of [i, j]) { const x = RATA[k][0] - TAN[k][1] * PUOLI * u, z = RATA[k][1] + TAN[k][0] * PUOLI * u; P.push(x, -.02, z, x, KORK[k] + .003, z); } I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); if (P.length) lisaa(g, mat({ lumi: '#e4edf3', sora: '#6d5642', savi: '#7d4a31', nurmi: '#3f6f2e' }[pinta] ?? '#b9854b', .9, { side: THREE.DoubleSide })); }
  for (const [x, z, n] of RATATIETO.hypyt ?? []) { const a = lahin(x, z) + Math.round(n / DS); nauha(-PUOLI + .16, PUOLI - .16, .007, mat(lumi ? '#2f6fb0' : '#f2c230', .8), a - 1, a); }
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
    const P = [], V = [], Nn = [], I = []; let ed = null, rengas = 0;
    const lisaaRengas = (i, v, sk = 1) => { const [x, z] = RATA[i], nx = -TAN[i][1] * u, nz = TAN[i][0] * u, mu = lumi ? 1 + .22 * Math.sin(i * .7) * Math.sin(i * .23 + u) * Math.min(1, i / 20, (N - i) / 20) : 1; for (let k = 0; k <= Sg; k++) { const a = k / Sg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(x + nx * (PUOLI + kesk + c * rx * sk), KORK[i] + (lumi ? 0 : .042) + s * ry * mu * sk, z + nz * (PUOLI + kesk + c * rx * sk)); Nn.push(nx * c, s, nz * c); V.push(v.r, v.g, v.b); } return rengas++; };
    for (let k = 0; k < N; k++) {
      const v = k % 12 === 0 ? panta : Math.floor(k / 12) % 4 === 0 ? pun : valk, sk = v === panta && !lumi ? 1.07 : 1, a = ed && ed.v === v ? ed.r : lisaaRengas(k, v, sk), b = lisaaRengas(mod(k + 1), v, sk); ed = { v, r: b };
      for (let q = 0; q < Sg; q++) { const A = a * (Sg + 1) + q, Bb = b * (Sg + 1) + q; u < 0 ? I.push(A, A + 1, Bb, A + 1, Bb + 1, Bb) : I.push(A, Bb, A + 1, A + 1, Bb, Bb + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I);
    const o = lisaa(g, mat('#fff', lumi ? .9 : sora || savi ? .6 : .26, { vertexColors: true, envMapIntensity: matto ? .9 : .55 })); o.castShadow = o.receiveShadow = true;
  }
  if (lumi) { const kpl = Math.floor(N / 28), k = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, .7, 6), mat('#e8641b', .6), kpl * 2), M = new THREE.Matrix4(); let n = 0; for (let q = 0; q < kpl; q++) for (const u of [-1, 1]) { const i = q * 28; k.setMatrixAt(n++, M.makeTranslation(RATA[i][0] - TAN[i][1] * u * (PUOLI + .16), .38, RATA[i][1] + TAN[i][0] * u * (PUOLI + .16))); } k.castShadow = true; maa.add(k); }
}
/** Purkaa vanhan radan ja rakentaa valitun. */
function rakennaMaailma(nro) {
  maa.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.normalMap?.dispose(); o.material.dispose(); } }); S.remove(maa); maa = new THREE.Group(); S.add(maa); siemen = 7;
  asetaRata(nro); const ulko = !['matto', 'savi'].includes(RATATIETO.pinta), lumi = RATATIETO.pinta === 'lumi';
  S.fog = ulko ? new THREE.Fog(lumi ? '#eadbd2' : '#dfe8ea', 30, 120) : null;
  taivasValo.color.set(lumi ? '#dbe9fb' : '#fff6e6'); taivasValo.groundColor.set(lumi ? '#a9bccb' : '#8a6a4c'); taivasValo.intensity = lumi ? .75 : .9;
  aur.color.set(lumi ? '#ffd9b0' : '#fff1da'); aur.intensity = lumi ? 1.9 : 2.3; R.toneMappingExposure = lumi ? 1.18 : 1.05;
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
