'use strict';
/* Kaikki, mikä näkyy: valot, sali, metsä, ajoura, autot, pöly ja lumisade. */
const R = new THREE.WebGLRenderer({ canvas: $('kuva'), antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const S = new THREE.Scene(); S.background = new THREE.Color('#e9dcc4');
const K = new THREE.PerspectiveCamera(55, 1, .04, 170);
{ // Pieni valohuone heijastuksia varten
  const h = new THREE.Scene(), l = (w, x, y, z, v) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...w), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v * .95) })); m.position.set(x, y, z); h.add(m); };
  h.background = new THREE.Color('#7d6a54'); for (let i = -2; i < 3; i++) l([1.2, .1, 7], i * 3, 5, 0, 7); l([14, 3, .1], 0, 3, -7, 4); l([20, .1, 20], 0, -2, 0, .12);
  S.environment = new THREE.PMREMGenerator(R).fromScene(h, .03).texture;
}
const taivasValo = new THREE.HemisphereLight('#fff6e6', '#8a6a4c', .9); S.add(taivasValo);
const aur = new THREE.DirectionalLight('#fff1da', 2.3); aur.castShadow = true; aur.shadow.mapSize.set(1024, 1024);
Object.assign(aur.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 26 }); aur.shadow.bias = -.0006; aur.shadow.normalBias = .01; S.add(aur, aur.target);
let maa = new THREE.Group(); S.add(maa); let LAVAZ = 11;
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
      lisaa(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshBasicMaterial({ color: '#f4fbff' }), i + .4, 6.2, .03, s);
      for (const u of [-1.8, -.6, .6, 1.8]) lisaa(LAATIKKO(.08, 2.3, .08), mat('#fff'), i + .4 + u, 6.2, .05, s);
      for (const u of [-1.12, 1.12]) lisaa(LAATIKKO(3.7, .09, .1), mat('#fff'), i + .4, 6.2 + u, .05, s);
    }
  }
  lisaa(new THREE.PlaneGeometry(44, 30), mat('#d8c7a8'), 0, 9, 0).rotation.x = Math.PI / 2;
  for (let x = -18; x <= 18; x += 6) { lisaa(LAATIKKO(.35, .6, 30), mat('#a87440'), x, 8.6, 0); lisaa(LAATIKKO(.5, .08, 24), new THREE.MeshBasicMaterial({ color: '#fffdf4' }), x + 3, 8.5, 0); }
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
  const lumi = RATATIETO.pinta === 'lumi', vari = lumi ? ['#6fa3d6', '#f6d9c4'] : ['#5b9bd8', '#e4eef2'];
  const t = piirros(16, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, vari[0]); l.addColorStop(.5, vari[1]); l.addColorStop(1, vari[1]); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  lisaa(new THREE.SphereGeometry(140, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false }));
  const pohja = nukka(lumi ? '#eaf1f6' : '#a08a6c', lumi ? .07 : .3), ruoho = nukka(lumi ? '#e6eef4' : '#6d7a3c', lumi ? .08 : .35); pohja.repeat.set(70, 50); ruoho.repeat.set(150, 150);
  const l = lisaa(new THREE.PlaneGeometry(280, 280), mat('#fff', 1, { map: ruoho, envMapIntensity: .2 }), 0, -.04, 0); l.rotation.x = -Math.PI / 2;
  const k = lisaa(new THREE.PlaneGeometry(42, 27), mat('#fff', 1, { map: pohja, envMapIntensity: .2 }), 0, -.015, 0); k.rotation.x = -Math.PI / 2; k.receiveShadow = true;
  // Kuuset: runko ja kolme kartiota, väri kärkeä kohti vaaleampi
  const osat = [[.16, .22, .8, .4, '#5a4330'], [0, 1.5, 2.2, 1.7, lumi ? '#6f8c86' : '#2f4a2c'], [0, 1.2, 1.9, 2.8, lumi ? '#a9c0c2' : '#38582f'], [0, .8, 1.6, 3.9, lumi ? '#e3edf1' : '#456a36']];
  const n = 150, M = new THREE.Matrix4(), q = new THREE.Quaternion(), paikat = [];
  for (let i = 0; i < n; i++) { const a = arpa() * Math.PI * 2, r = 1 + arpa() ** 1.5 * 1.1, x = Math.cos(a) * 29 * r, z = Math.sin(a) * 21 * r; if (z > 11 && Math.abs(x) < 11) continue; paikat.push([x, z, .9 + arpa() * 1.3]); }
  for (const [r0, r1, h, y, c] of osat) { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(r0, r1, h, 9), mat(c, 1, { envMapIntensity: .25 }), paikat.length); paikat.forEach(([x, z, s], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y * s - .05, z), q, new THREE.Vector3(s, s, s)))); maa.add(m); }
  // Soraharjut tai lumikasat radan ulkopuolella
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .4, s = 1.4 + arpa() * 1.6, o = lisaa(new THREE.SphereGeometry(1, 14, 8), mat(lumi ? '#edf4f8' : '#94805f', 1, { envMapIntensity: .2 }), Math.cos(a) * 23, -.25, Math.sin(a) * 15.5); if (o.position.z > 11 && Math.abs(o.position.x) < 12) o.visible = false; o.scale.set(s * 1.7, s * .75, s); o.rotation.y = arpa() * 3; }
  // Lakanat aidassa
  const nimio = piirros(1024, 160, (g, w, h) => { g.fillStyle = '#c8321f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 118px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIKKURATA', w / 2, h / 2 + 8); });
  for (const x of [-9, 0, 9]) { lisaa(new THREE.PlaneGeometry(6.4, 1), new THREE.MeshStandardMaterial({ map: nimio, roughness: .9 }), x, .55, -12.4); for (const u of [-3.2, 3.2]) lisaa(LAATIKKO(.07, 1.2, .07), mat('#5a4330'), x + u, .55, -12.44); }
  rakennaLava(13.4, false);
}
/** Ajoura, reunat, rampit, maaliviiva ja portti nykyiselle radalle. */
function rakennaRata() {
  const pinta = RATATIETO.pinta, lumi = pinta === 'lumi', sora = pinta === 'sora';
  const nauha = (a, b, y, material, i0 = 0, i1 = N) => {
    const P = [], U = [], I = [];
    for (let k = i0; k <= i1; k++) { const i = mod(k), [x, z] = RATA[i], [tx, tz] = TAN[i]; for (const o of [a, b]) { P.push(x - tz * o, KORK[i] + y, z + tx * o); U.push(k * DS * 2.5, o * 2.5); } if (k < i1) { const q = (k - i0) * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const o = lisaa(g, material); material.side = THREE.DoubleSide; o.receiveShadow = true; return o;
  };
  if (pinta === 'matto') { const p = nukka(RATATIETO.id === 'sali' ? '#a53a2a' : '#1f5a6e', .28); p.repeat.set(67, 42); lisaa(LAATIKKO(27.2, .02, 17), mat('#fff', 1, { map: p, envMapIntensity: .15 }), 0, -.012, 0).receiveShadow = true; }
  nauha(-PUOLI, PUOLI, .003, mat('#fff', 1, { map: nukka(lumi ? '#d3dfe8' : sora ? '#8a6f55' : '#4a4644', lumi ? .1 : .32), envMapIntensity: .15 }));
  if (!lumi && !sora) for (const u of [-1, 1]) nauha(u * (PUOLI - .15), u * (PUOLI - .11), .006, mat('#f7f2e8', .8));
  if (lumi || sora) for (const u of [-1, 1]) nauha(u * .16, u * .55, .0045, mat(lumi ? '#b9cbd9' : '#735a44', .95, { transparent: true, opacity: .45 })); // ajettu ura
  // Ramppien kyljet
  { const P = [], I = []; for (const u of [-1, 1]) for (let i = 0; i < N; i++) { const j = mod(i + 1); if (KORK[i] + KORK[j] < .002) continue; const q = P.length / 3; for (const k of [i, j]) { const x = RATA[k][0] - TAN[k][1] * PUOLI * u, z = RATA[k][1] + TAN[k][0] * PUOLI * u; P.push(x, -.02, z, x, KORK[k] + .003, z); } I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); if (P.length) lisaa(g, mat(lumi ? '#e4edf3' : sora ? '#6d5642' : '#b9854b', .9, { side: THREE.DoubleSide })); }
  for (const [x, z, n] of RATATIETO.hypyt) { const a = lahin(x, z) + Math.round(n / DS); nauha(-PUOLI + .16, PUOLI - .16, .007, mat(lumi ? '#2f6fb0' : '#f2c230', .8), a - 1, a); }
  // Maaliviiva ja ajanottoportti
  const m = new THREE.Group(); m.position.set(RATA[0][0], KORK[0], RATA[0][1]); m.rotation.y = -Math.atan2(TAN[0][1], TAN[0][0]); maa.add(m);
  const ruutu = piirros(256, 32, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); } });
  const ml = lisaa(new THREE.PlaneGeometry(PUOLI * 2 - .3, .3), mat('#fff', .8, { map: ruutu }), 0, .009, 0, m); ml.rotation.set(-Math.PI / 2, 0, Math.PI / 2); ml.receiveShadow = true;
  const portti = mat('#1d1714', .5); for (const u of [-1, 1]) lisaa(LAATIKKO(.06, 1.2, .06), portti, 0, .6, u * (PUOLI + .14), m).castShadow = true;
  lisaa(LAATIKKO(.06, .24, PUOLI * 2 + .34), portti, 0, 1.2, 0, m);
  const kyltti = piirros(1024, 96, (g, w, h) => { g.fillStyle = '#c8321f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 78px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LÄHTÖ JA MAALI', w / 2, h / 2 + 5); });
  for (const u of [-1, 1]) lisaa(new THREE.PlaneGeometry(PUOLI * 2 + .3, .22), new THREE.MeshStandardMaterial({ map: kyltti }), u * .032, 1.2, 0, m).rotation.y = u * Math.PI / 2;
  // Reunat: matolla väriputki, soralla salaojaputki, lumella penkka ja aurauskepit
  const vari = lumi ? ['#f3f8fb', '#f3f8fb', '#e6eff5'] : sora ? ['#26231f', '#e0b325', '#26231f'] : ['#f4f0e8', RATATIETO.id === 'sali' ? '#c8321f' : '#2c8aa6', '#5b5650'];
  const [valk, pun, panta] = vari.map(c => new THREE.Color(c)), Sg = lumi ? 10 : 8, rx = lumi ? .2 : .045, ry = lumi ? .15 : .045, kesk = lumi ? .1 : 0;
  for (const u of [-1, 1]) {
    const P = [], V = [], Nn = [], I = []; let ed = null, rengas = 0;
    const lisaaRengas = (i, v) => { const [x, z] = RATA[i], nx = -TAN[i][1] * u, nz = TAN[i][0] * u, mu = lumi ? 1 + .22 * Math.sin(i * .7) * Math.sin(i * .23 + u) * Math.min(1, i / 20, (N - i) / 20) : 1; for (let k = 0; k <= Sg; k++) { const a = k / Sg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(x + nx * (PUOLI + kesk + c * rx), KORK[i] + (lumi ? 0 : .042) + s * ry * mu, z + nz * (PUOLI + kesk + c * rx)); Nn.push(nx * c, s, nz * c); V.push(v.r, v.g, v.b); } return rengas++; };
    for (let k = 0; k < N; k++) {
      const v = k % 12 === 0 ? panta : Math.floor(k / 12) % 4 === 0 ? pun : valk, a = ed && ed.v === v ? ed.r : lisaaRengas(k, v), b = lisaaRengas(mod(k + 1), v); ed = { v, r: b };
      for (let q = 0; q < Sg; q++) { const A = a * (Sg + 1) + q, Bb = b * (Sg + 1) + q; u < 0 ? I.push(A, A + 1, Bb, A + 1, Bb + 1, Bb) : I.push(A, Bb, A + 1, A + 1, Bb, Bb + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I);
    const o = lisaa(g, mat('#fff', lumi ? .9 : sora ? .6 : .35, { vertexColors: true })); o.castShadow = o.receiveShadow = true;
  }
  if (lumi) { const kpl = Math.floor(N / 28), k = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, .7, 6), mat('#e8641b', .6), kpl * 2), M = new THREE.Matrix4(); let n = 0; for (let q = 0; q < kpl; q++) for (const u of [-1, 1]) { const i = q * 28; k.setMatrixAt(n++, M.makeTranslation(RATA[i][0] - TAN[i][1] * u * (PUOLI + .16), .38, RATA[i][1] + TAN[i][0] * u * (PUOLI + .16))); } k.castShadow = true; maa.add(k); }
}
/** Purkaa vanhan radan ja rakentaa valitun. */
function rakennaMaailma(nro) {
  maa.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); S.remove(maa); maa = new THREE.Group(); S.add(maa); siemen = 7;
  asetaRata(nro); const ulko = RATATIETO.pinta !== 'matto', lumi = RATATIETO.pinta === 'lumi';
  S.fog = ulko ? new THREE.Fog(lumi ? '#eadbd2' : '#dfe8ea', 30, 120) : null;
  taivasValo.color.set(lumi ? '#dbe9fb' : '#fff6e6'); taivasValo.groundColor.set(lumi ? '#a9bccb' : '#8a6a4c'); taivasValo.intensity = lumi ? .75 : .9;
  aur.color.set(lumi ? '#ffd9b0' : '#fff1da'); aur.intensity = lumi ? 1.9 : 2.3; R.toneMappingExposure = lumi ? 1.18 : 1.05;
  ulko ? rakennaUlko() : rakennaSali(); rakennaRata(); jaljet.nollaa(); hiutaleet.visible = lumi;
}
/* Pehmeä kosketusvarjo pyörien ja pohjan alla. Se kiinnittää auton pintaan myös vastavalossa. */
const kosketusvarjo = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d');
  const laikka = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.45, `rgba(0,0,0,${a * .7})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const px = x => 64 + x * 250, py = z => 48 + z * 250; laikka(64, 48, 52, 26, .4); for (const x of [ETU, -TAKA]) for (const u of [-1, 1]) laikka(px(x), py(u * .105), 13, 11, .85);
  return { muoto: new THREE.PlaneGeometry(128 / 250, 96 / 250), pinta: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
})();
/** Buggyn malli. Keula osoittaa +x-suuntaan, y = 0 on maton pinta. */
function teeAuto(haamu, vari = '#ef7a1a', numero = '8') {
  const kaikki = new THREE.Group(), kori = new THREE.Group(); kaikki.add(kori);
  const hm = haamu && new THREE.MeshBasicMaterial({ color: '#2f7fd0', transparent: true, opacity: .3, depthWrite: false });
  const M = (...a) => hm || mat(...a);
  const L = (g, m, x, y, z, k = kori) => { const o = lisaa(g, m, x, y, z, k); o.castShadow = !haamu; return o; };
  const musta = M('#1b1b1d', .5), hiili = M('#2b2b2f', .35), metalli = M('#d5d8dc', .25, { metalness: .9, envMapIntensity: 1 });
  const maali = M(vari, .22, { metalness: .15, envMapIntensity: 1.1 }), valkoinen = M('#fbf6ec', .3);
  L(LAATIKKO(.36, .006, .085), hiili, .005, .024, 0);
  // Kori: tiheä pinta profiilien välillä, maalaus piirretty kuvana (vaaka = pituus, pysty = ympäri)
  const PROF = [[-.168, .028, .016, .032, .056], [-.13, .05, .03, .028, .08], [-.06, .062, .036, .027, .104], [-.01, .064, .036, .027, .112], [.04, .056, .031, .027, .1], [.09, .042, .026, .028, .073], [.15, .03, .02, .03, .056], [.2, .019, .013, .034, .045]];
  {
    const pit = 48, ymp = 32, P = [], U = [], I = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i <= pit; i++) {
      const f = i / pit * (PROF.length - 1), k = Math.min(PROF.length - 2, Math.floor(f)), t = f - k, q = [0, 1, 2, 3, 4].map(n => cr(PROF[Math.max(0, k - 1)][n], PROF[k][n], PROF[k + 1][n], PROF[Math.min(PROF.length - 1, k + 2)][n], t));
      for (let j = 0; j <= ymp; j++) { // superellipsi: kylki pysty, katto kaareva
        const w = j / ymp * Math.PI, c = Math.cos(w), sn = Math.sin(w), lev = lerp(q[1], q[2], sn ** 3);
        P.push(q[0], q[3] + (q[4] - q[3]) * sn ** .75, -Math.sign(c) * Math.abs(c) ** .6 * lev * (1 + .25 * (1 - Math.abs(c)))); U.push(i / pit, j / ymp);
      }
    }
    for (let i = 0; i < pit; i++) for (let j = 0; j < ymp; j++) { const q = i * (ymp + 1) + j; I.push(q, q + 1, q + ymp + 1, q + 1, q + ymp + 2, q + ymp + 1); }
    for (const e of [0, pit]) for (let j = 1; j < ymp; j++) { const q = e * (ymp + 1); I.push(q, q + j, q + j + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    let m = hm;
    if (!haamu) {
      const maalaus = piirros(1024, 512, (g, w, h) => {
        const kuvio = (vari, ...p) => { g.fillStyle = vari; for (const pp of [0, 1]) { g.beginPath(); p.forEach(([x, y], i) => { const Y = (pp ? 1 - y : y) * h; i ? g.lineTo(x * w, Y) : g.moveTo(x * w, Y); }); g.closePath(); g.fill(); } };
        g.fillStyle = vari; g.fillRect(0, 0, w, h);
        kuvio('#fbf6ec', [0, .5], [0, .455], [1, .42], [1, .5]);                              // keskiraita
        kuvio('#fbf6ec', [0, .14], [.35, .1], [.8, .2], [1, .26], [1, .2], [.8, .13], [.35, .03], [0, .06]); // kylkiraita
        kuvio('#15181d', [.29, .27], [.335, .39], [.5, .39], [.51, .22]);                      // sivulasi
        kuvio('#15181d', [.535, .21], [.525, .5], [.655, .5], [.665, .3]);                     // tuulilasi
        g.font = '800 74px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1d1714';
        for (const [y, k] of [[.8, 0], [.2, Math.PI]]) { g.save(); g.translate(.175 * w, y * h); g.rotate(k); g.scale(1, 1.1); g.fillText(numero, 0, 0); g.restore(); }
      });
      m = mat('#fff', .24, { map: maalaus, metalness: .05, envMapIntensity: 1 });
    }
    m.side = THREE.DoubleSide; L(g, m, 0, 0, 0);
  }
  // Siipi
  const siipi = new THREE.Group(); siipi.position.set(-.19, .135, 0); siipi.rotation.z = .16; kori.add(siipi);
  const teksti = haamu ? null : piirros(512, 160, (g, w, h) => { g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8321f'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#1d1714'; g.font = '800 92px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIKKURATA', w / 2, 68); });
  L(LAATIKKO(.062, .004, .17), valkoinen, 0, 0, 0, siipi);
  if (teksti) { const t = L(new THREE.PlaneGeometry(.17, .062), new THREE.MeshStandardMaterial({ map: teksti, roughness: .4 }), 0, .0026, 0, siipi); t.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); t.castShadow = false; }
  for (const u of [-1, 1]) L(LAATIKKO(.078, .036, .003), maali, 0, .003, u * .086, siipi);
  L(LAATIKKO(.004, .014, .17), valkoinen, -.031, .008, 0, siipi);
  const tolpat = []; for (const u of [-.022, .022]) { const o = L(LAATIKKO(.006, .07, .005), musta, -.172, .103, u); o.rotation.z = .35; tolpat.push(o); }
  // Iskaritornit, iskarit ja tukivarret
  const pyorat = [], jousi = M('#c8321f', .4);
  for (const [x, e] of [[ETU, 1], [-TAKA, -1]]) {
    L(LAATIKKO(.004, .016, .078), hiili, x - e * .004, .1, 0); for (const u of [-1, 1]) { const o = L(LAATIKKO(.004, .05, .012), hiili, x - e * .004, .078, u * .024); o.rotation.x = u * .32; }
    for (const u of [-1, 1]) {
      const v = (a, b, r, m) => { const d = new THREE.Vector3().subVectors(b, a), o = L(new THREE.CylinderGeometry(r, r, d.length(), 10), m, 0, 0, 0); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
      const V3 = (a, b, c) => new THREE.Vector3(a, b, c), yla = V3(x + e * .004, .103, u * .034), ala = V3(x + e * .004, .036, u * .074);
      v(yla, ala, .0028, metalli); v(yla, V3(x + e * .004, .072, u * .0525), .0074, metalli);
      for (let q = 0; q < 6; q++) { const o = L(new THREE.TorusGeometry(.0078, .0012, 5, 12), jousi, 0, 0, 0); o.position.lerpVectors(yla, ala, .42 + q * .085); o.quaternion.setFromUnitVectors(V3(0, 0, 1), V3().subVectors(ala, yla).normalize()); }
      v(V3(x - .02, .03, u * .03), V3(x, .034, u * .088), .0045, musta); v(V3(x + .02, .03, u * .03), V3(x, .034, u * .088), .0045, musta); v(V3(x - e * .01, .056, u * .035), V3(x, .056, u * .086), .0022, metalli);
      // Pyörä: rengas, valkoinen vanne ja nappulat
      const napa = new THREE.Group(); napa.position.set(x, .042, u * .105); kaikki.add(napa); const pyora = new THREE.Group(); napa.add(pyora);
      const lev = e > 0 ? .034 : .042, profiili = [[.028, -.5], [.036, -.5], [.0395, -.36], [.0395, .36], [.036, .5], [.028, .5]].map(q => new THREE.Vector2(q[0], q[1] * lev));
      const r = L(new THREE.LatheGeometry(profiili, 28), M('#201f20', .92), 0, 0, 0, pyora); r.rotation.x = Math.PI / 2; r.material.side = THREE.DoubleSide;
      const vanne = L(new THREE.LatheGeometry([[.003, .3], [.02, .34], [.026, .46], [.0285, .5]].map(q => new THREE.Vector2(q[0], q[1] * lev * u)), 24), valkoinen, 0, 0, 0, pyora); vanne.rotation.x = Math.PI / 2; valkoinen.side = THREE.DoubleSide;
      const sisus = L(new THREE.CircleGeometry(.029, 20), musta, 0, 0, -u * lev * .2, pyora); if (u > 0) sisus.rotation.y = Math.PI;
      const mutt = L(new THREE.CylinderGeometry(.0055, .0055, .01, 6), jousi, 0, 0, u * lev * .36, pyora); mutt.rotation.x = Math.PI / 2;
      for (let q = 0; q < 5; q++) { const a = q / 5 * Math.PI * 2, o = L(new THREE.CircleGeometry(.0032, 8), musta, Math.cos(a) * .017, Math.sin(a) * .017, u * lev * .352, pyora); if (u < 0) o.rotation.y = Math.PI; }
      if (!haamu) { const nn = 26, n = new THREE.InstancedMesh(LAATIKKO(.004, .0042, .0042), M('#161516', .95), nn * 5), A = new THREE.Object3D(); let c = 0; for (let q = 0; q < nn; q++) for (let w = 0; w < 5; w++) { const a = (q + (w % 2) * .5) / nn * Math.PI * 2; A.position.set(Math.cos(a) * .0414, Math.sin(a) * .0414, (w - 2) * lev * .165); A.rotation.set(0, 0, a); A.updateMatrix(); n.setMatrixAt(c++, A.matrix); } pyora.add(n); }
      pyorat.push({ napa, pyora, etu: e > 0, u });
    }
  }
  const puskuri = L(LAATIKKO(.018, .008, .1), musta, .212, .028, 0); puskuri.rotation.z = .3;
  const ant = L(new THREE.CylinderGeometry(.0009, .0009, .12, 4), musta, -.08, .15, -.03); ant.rotation.z = .2;
  const varjo = haamu ? null : lisaa(kosketusvarjo.muoto, kosketusvarjo.pinta, 0, .001, 0, kaikki); if (varjo) { varjo.rotation.x = -Math.PI / 2; varjo.renderOrder = 1; }
  S.add(kaikki); kaikki.rotation.order = 'YZX';
  return { kaikki, varjo, kori, pyorat, siipi, tolpat, jousi: 0, jousiV: 0 };
}
/** Sulauttaa ryhmän osat yhdeksi verkoksi, jotta monta autoa pyörii puhelimessakin. */
function sulauta(ryhma) {
  ryhma.updateMatrixWorld(true); const kanta = new THREE.Matrix4().copy(ryhma.matrixWorld).invert(), P = [], Nn = [], V = [], kuvat = [], v = new THREE.Vector3(), M = new THREE.Matrix4(), NM = new THREE.Matrix3();
  ryhma.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return; M.multiplyMatrices(kanta, o.matrixWorld); NM.getNormalMatrix(M);
    if (o.material.map) { const k = new THREE.Mesh(o.geometry, o.material); M.decompose(k.position, k.quaternion, k.scale); k.castShadow = o.castShadow; kuvat.push(k); return; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = g.attributes.normal, c = o.material.color;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); Nn.push(v.x, v.y, v.z); V.push(c.r, c.g, c.b); }
  });
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', Nn], ['color', V]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
  ryhma.clear(); const m = new THREE.Mesh(g, mat('#fff', .5, { vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; ryhma.add(m, ...kuvat);
}
function teeVastustaja(vari, numero) { const m = teeAuto(false, vari, numero); S.remove(m.kaikki); for (const p of m.pyorat) sulauta(p.pyora); sulauta(m.kori); S.add(m.kaikki); m.sulautettu = true; return m; }
function asetaAuto(m, a, dt) {
  m.kaikki.position.set(a.x, a.y + .004, a.z); m.kaikki.rotation.set(a.kall, -a.psi, a.nokka);
  if (m.varjo) m.varjo.visible = !a.ilmassa;
  if (a.isku) { m.jousiV -= a.isku * .55; a.isku = 0; }
  m.jousiV += (-m.jousi * 900 - m.jousiV * 26) * dt; m.jousi = rajaa(m.jousi + m.jousiV * dt, -.014, .014);
  m.kori.position.y = m.jousi + (a.ilmassa ? .006 : 0);
  m.kori.rotation.x = rajaa(-a.ay * .0052, -.09, .09); m.kori.rotation.z = rajaa(a.ax * .0042, -.06, .06);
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
const PURSKE = { sora: new THREE.Color('#b59a78'), lumi: new THREE.Color('#ffffff') };
function pollyta(a, dt) {
  const v = PURSKE[RATATIETO.pinta]; if (!v || a.ilmassa) return; const maara = (a.sutii * 1.2 + a.luisto * .9 + Math.abs(a.v) * .035) * dt * 55, c = Math.cos(a.psi), s = Math.sin(a.psi);
  for (let k = maara + Math.random(); k >= 1; k--) { const u = Math.random() < .5 ? .1 : -.1; hiukkaset.heita(a.x - c * .16 - s * u, a.y + .015, a.z - s * .16 + c * u, -c * (.4 + a.sutii * 2) + a.v * c * .25 + (Math.random() - .5) * .7, .5 + Math.random() * (.7 + a.sutii), -s * (.4 + a.sutii * 2) + a.v * s * .25 + (Math.random() - .5) * .7, v, .02 + Math.random() * .035, .35 + Math.random() * .4); }
}
/** Renkaanjäljet: rengaspuskuri lyhyitä nelikulmioita. */
const jaljet = (() => {
  const n = 1400, P = new Float32Array(n * 12), I = []; for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), o = new THREE.Mesh(g, m); o.frustumCulled = false; S.add(o); let k = 0;
  return {
    nollaa() { P.fill(0); g.attributes.position.needsUpdate = true; k = 0; m.color.set({ matto: '#15120f', sora: '#4d3a29', lumi: '#8fa9bd' }[RATATIETO.pinta]); m.opacity = RATATIETO.pinta === 'matto' ? .35 : .4; },
    piirra(malli, a) {
      const nyt = []; const c = Math.cos(a.psi), s = Math.sin(a.psi), aina = RATATIETO.pinta !== 'matto';
      if (!a.ilmassa && (aina ? Math.abs(a.v) > .4 : a.luisto > .25 || a.sutii > .2)) for (const u of [-.105, .105]) { const x = a.x - c * .135 - s * u, z = a.z - s * .135 + c * u; nyt.push([x - s * .017, z + c * .017, x + s * .017, z - c * .017]); }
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
