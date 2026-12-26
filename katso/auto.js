'use strict';
/* RC-autojen mallit. Kunkin automallin osat rakennetaan, kun autoa ensi kerran tarvitaan, ja sulautetaan materiaaleittain, joten jokainen auto käyttää samoja muotoja ja vain maalaus vaihtuu.
   Keula osoittaa +x-suuntaan, y = 0 on radan pinta, mitat metrejä. */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Kerää osat ja yhdistää ne yhdeksi muodoksi materiaalia kohti. */
class Koonti {
  constructor() { this.osat = new Map(); }
  lisaa(aine, geo, x = 0, y = 0, z = 0, k = null, s = null) {
    const m = new THREE.Matrix4().compose(V3(x, y, z), k?.isQuaternion ? k : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(k ?? [0, 0, 0]))), s ?? V3(1, 1, 1));
    if (!this.osat.has(aine)) this.osat.set(aine, []); this.osat.get(aine).push([geo, m]); return this;
  }
  /** Tanko pisteestä a pisteeseen b. */
  tanko(aine, a, b, r0, r1 = r0, sivuja = 12) { const d = V3().subVectors(b, a), p = V3().addVectors(a, b).multiplyScalar(.5); return this.lisaa(aine, new THREE.CylinderGeometry(r1, r0, d.length(), sivuja), p.x, p.y, p.z, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); }
  valmis(m4 = null) {
    const ulos = {}; for (const [aine, l] of this.osat) {
      const P = [], Nn = [], U = [], I = [], v = V3(), nm = new THREE.Matrix3();
      for (const [g, m] of l) {
        const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; nm.getNormalMatrix(m); const kaanna = m.determinant() < 0;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); Nn.push(v.x, v.y, v.z); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
        const ix = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i); for (let i = 0; i < ix.length; i += 3) kaanna ? I.push(o + ix[i], o + ix[i + 2], o + ix[i + 1]) : I.push(o + ix[i], o + ix[i + 1], o + ix[i + 2]);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); if (m4) g.applyMatrix4(m4); ulos[aine] = g;
    } return ulos;
  }
}
/** Levy ääriviivasta [x, y], reiät ympyröinä [x, y, säde]. Paksuus z-suuntaan, keskellä nolla. */
function levy(pisteet, paksuus, reiat = [], viiste = .0006) {
  const s = new THREE.Shape(pisteet.map(p => new THREE.Vector2(...p))); for (const [x, y, r] of reiat) { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: paksuus - 2 * viiste, bevelEnabled: true, bevelThickness: viiste, bevelSize: viiste, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -paksuus / 2 + viiste); return g;
}
const peilaa = p => [...p, ...p.slice().reverse().filter(q => Math.abs(q[0]) > 1e-6).map(([x, y]) => [-x, y])];

const AINEET = (() => {
  const m = (color, roughness, metalness = 0, lisa = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...lisa });
  // Hiilikuidun palttina
  const kuitu = piirros(64, 64, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = (x + y) % 4 < 2, l = g.createLinearGradient(x * 8, y * 8, x * 8 + (a ? 8 : 0), y * 8 + (a ? 0 : 8)); l.addColorStop(0, '#1b1c1f'); l.addColorStop(.5, a ? '#3d4045' : '#2b2d31'); l.addColorStop(1, '#17181a'); g.fillStyle = l; g.fillRect(x * 8, y * 8, 8, 8); } }, [40, 40]);
  // Renkaan kylki: kohokirjaimet ja uria
  const kylki = piirros(512, 512, (g, w) => {
    g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.strokeStyle = '#2b2b2b'; g.lineWidth = 3; for (const r of [.985, .95, .79, .75]) { g.beginPath(); g.arc(0, 0, r * w / 2, 0, 7); g.stroke(); }
    g.fillStyle = '#77736c'; g.font = '800 34px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [t, a0] of [['PIKKURATA', 0], ['PIKKURATA', Math.PI]]) [...t].forEach((k, i) => { g.save(); g.rotate(a0 + (i - (t.length - 1) / 2) * .125); g.translate(0, -.87 * w / 2); g.fillText(k, 0, 0); g.restore(); });
  });
  return {
    muovi: m('#17181a', .62), hiili: m('#ffffff', .34, .1, { map: kuitu }), alu: m('#b9bec4', .3, .95), teras: m('#dfe2e5', .18, 1), kulta: m('#c79a4a', .28, .9), anod: m('#c8321f', .3, .85), musta: m('#0c0c0d', .4, .3),
    jousi: m('#f4efe4', .35, .1), takavalo: m('#d01a10', .25, 0, { emissive: '#7a0a05' }), etuvalo: m('#fdf8e2', .15, 0, { emissive: '#6b6550' }), kumi: m('#1d1d1d', .93), kylki: m('#ffffff', .86, 0, { map: kylki }), vanne: m('#f3eee2', .3), siipi: null, akryyli: m('#f6f0e3', .22)
  };
})();
const pinni = { lista: [] }; // nastat: näkyvät vain tarkassa kuvassa

/** Kori: poikkileikkaus on kulmikas viisipisteinen profiili, jonka kulmat pyöristetään. Palauttaa muodon, uv: u = pituus, v = profiilin osa. */
const KORIN_X = [-.152, -.118, -.072, -.026, .008, .034, .062, .088, .122, .158];
function korimuoto() {
  //        y0    w0    y1    w1    y2    w2    y3    w3    y4
  const A = [[.030, .029, .050, .029, .055, .021, .060, .013, .061], [.027, .044, .051, .046, .058, .033, .068, .019, .070], [.025, .057, .050, .061, .060, .042, .084, .026, .087], [.025, .061, .048, .065, .059, .045, .097, .029, .101],
    [.025, .060, .046, .063, .056, .044, .099, .030, .103], [.025, .055, .044, .058, .052, .041, .092, .029, .096], [.026, .046, .042, .049, .048, .037, .067, .028, .070], [.027, .036, .042, .039, .047, .031, .052, .024, .054], [.029, .027, .042, .028, .046, .022, .048, .016, .049], [.031, .017, .039, .018, .0415, .014, .043, .010, .0435]];
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), pit = 54, P = [], U = [], I = [];
  const asema = f => { const k = Math.min(A.length - 2, Math.floor(f)), t = f - k, a = i => rajaa(i, 0, A.length - 1), c = n => cr(A[a(k - 1)][n], A[k][n], A[k + 1][n], A[a(k + 2)][n], t); return { x: cr(KORIN_X[a(k - 1)], KORIN_X[k], KORIN_X[k + 1], KORIN_X[a(k + 2)], t), k: A[0].map((_, n) => c(n)) }; };
  let leveys = 0;
  for (let i = 0; i <= pit; i++) {
    const { x, k: q } = asema(i / pit * (A.length - 1)), puoli = [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]], [q[8], 0]], R = []; // [y, z]
    const piste = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    // Reuna, kaari kulman yli, suora osuus…
    R.push([puoli[0], 0]); for (let n = 1; n < 4; n++) { const a = piste(puoli[n - 1], puoli[n], n === 1 ? .62 : .74), b = piste(puoli[n], puoli[n + 1], n === 3 ? .42 : .26); for (let s = 0; s <= 5; s++) { const t = s / 5, e = piste(a, puoli[n], t), f = piste(puoli[n], b, t); R.push([piste(e, f, t), n - .3 + t * .6]); } } R.push([puoli[4], 4]);
    const koko = [...R.map(([p, v]) => [p[0], p[1], v]), ...R.slice(0, -1).reverse().map(([p, v]) => [p[0], -p[1], 8 - v])]; leveys = koko.length;
    for (const [y, z, v] of koko) { P.push(x, y, z * 1.1); U.push(i / pit, v / 8); }
  }
  for (let i = 0; i < pit; i++) for (let j = 0; j < leveys - 1; j++) { const q = i * leveys + j; I.push(q, q + leveys, q + 1, q + 1, q + leveys, q + leveys + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Korin maalaus. x = 0 perä … 1 keula, y = profiilin osa 0 … 8 (4 = keskiviiva, 1–2 kylkikansi, 2–3 ohjaamon kylki). */
function maalaa(vari, numero, koko = '1:10') {
  return piirros(1536, 1024, (g, w, h) => {
    const Y = v => h - v / 8 * h, c = new THREE.Color(vari), tumma = '#' + c.clone().multiplyScalar(.42).getHexString(), vaalea = '#fbf6ec', musta = '#121417';
    const kuvio = (f, ...p) => { g.fillStyle = f; for (const s of [0, 1]) { g.beginPath(); p.forEach(([x, v], i) => { const y = Y(s ? 8 - v : v); i ? g.lineTo(x * w, y) : g.moveTo(x * w, y); }); g.closePath(); g.fill(); } };
    g.fillStyle = vari; g.fillRect(0, 0, w, h);
    kuvio(tumma, [0, 0], [1, 0], [1, .5], [.72, .42], [.5, .75], [.2, .35], [0, .6]);                        // helma
    kuvio(vaalea, [0, .72], [.2, .47], [.5, .87], [.72, .54], [1, .66], [1, .82], [.72, .72], [.5, 1.06], [.2, .66], [0, .9]);
    kuvio(vaalea, [0, 3.35], [.3, 3.55], [.62, 3.4], [1, 2.6], [1, 4], [0, 4]);                               // keskiraita
    kuvio(tumma, [0, 3.72], [.3, 3.8], [.62, 3.76], [1, 3.5], [1, 4], [0, 4]);
    kuvio(musta, [.33, 2.22], [.36, 2.86], [.535, 2.88], [.565, 2.2]);                                        // sivulasi
    kuvio(musta, [.585, 2.95], [.585, 4], [.735, 4], [.75, 2.9]);                                             // tuulilasi
    kuvio(musta, [.2, 2.3], [.235, 2.8], [.305, 2.84], [.3, 2.24]);
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(20,16,12,.55)'; for (const s of [0, 1]) { g.beginPath(); [[.315, 2.15], [.345, 2.95], [.55, 2.96], [.58, 2.1], [.315, 2.15]].forEach(([x, v], i) => { const y = Y(s ? 8 - v : v); i ? g.lineTo(x * w, y) : g.moveTo(x * w, y); }); g.stroke(); }
    // Heijastus laseissa
    for (const s of [0, 1]) { const y = Y(s ? 5.3 : 2.7); g.fillStyle = 'rgba(190,215,235,.16)'; g.beginPath(); g.moveTo(.4 * w, y - 26); g.lineTo(.44 * w, y - 26); g.lineTo(.42 * w, y + 60); g.lineTo(.38 * w, y + 60); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const teksti = (t, x, v, koko, f, venytys = 1) => { for (const s of [0, 1]) { g.save(); g.translate(x * w, Y(s ? 8 - v : v)); g.scale(1, venytys); if (s) g.rotate(Math.PI); g.font = `800 ${koko}px "Saira Condensed","Arial Narrow",Arial`; g.fillStyle = f; g.fillText(t, 0, 0); g.restore(); } };
    teksti('PIKKURATA', .42, 1.52, 74, '#1d1714', .9); teksti(numero, .13, 2.05, 118, vaalea, 1.05); teksti(koko, .83, 1.6, 46, vaalea);
    g.save(); g.translate(.8 * w, Y(4)); g.rotate(-Math.PI / 2); g.font = '800 92px "Saira Condensed","Arial Narrow",Arial'; g.fillStyle = vaalea; g.fillText(numero, 0, 0); g.restore();
  });
}
const siipiKuva = vari => piirros(1024, 512, (g, w, h) => {
  g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, w, h); g.fillStyle = vari; g.beginPath(); g.moveTo(0, 0); g.lineTo(.2 * w, 0); g.lineTo(.09 * w, h); g.lineTo(0, h); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(.8 * w, 0); g.lineTo(.91 * w, h); g.lineTo(w, h); g.fill();
  g.fillStyle = '#1d1714'; g.font = '800 150px "Saira Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIKKURATA', w / 2, h * .52);
});

/* Muiden autojen korit poikkileikkauksina perästä keulaan: [x, helman korkeus, helman leveys, olkalinja, olan leveys, katto tai kansi, sen leveys].
   lasit: sivulasit, tuulilasi ja takalasi x-väleinä. aukko = pyöräaukon säde. siipi: paikka, koko ja telineen alapää. */
const KORIT = {
  st: { rivit: [[-.2, .07, .06, .105, .062, .11, .055], [-.17, .06, .08, .112, .082, .117, .074], [-.062, .05, .085, .112, .085, .118, .078], [-.045, .05, .085, .112, .085, .165, .06], [.02, .05, .085, .11, .083, .172, .058], [.078, .05, .08, .104, .078, .11, .068], [.15, .052, .066, .09, .064, .095, .055], [.22, .055, .04, .07, .04, .074, .032]],
    sivut: [[-.036, -.008], [0, .04]], tuuli: [.028, .072], taka: [-.06, -.047], siipi: [-.2, .15, .9, .1] },
  sc: { rivit: [[-.265, .07, .12, .122, .125, .127, .115], [-.24, .055, .138, .128, .138, .133, .125], [-.155, .052, .148, .132, .146, .136, .13], [-.075, .048, .145, .13, .142, .136, .128], [-.055, .048, .145, .13, .142, .186, .096], [0, .048, .145, .128, .142, .196, .092], [.04, .048, .145, .126, .142, .189, .092], [.1, .05, .146, .125, .143, .131, .12], [.17, .052, .148, .125, .144, .129, .124], [.24, .06, .135, .11, .13, .115, .112], [.27, .075, .11, .095, .105, .099, .09]],
    sivut: [[-.046, -.006], [.002, .058]], tuuli: [.046, .096], taka: [-.073, -.057], aukko: .063 },
  tc: { rivit: [[-.205, .03, .08, .078, .082, .082, .07], [-.19, .016, .09, .083, .089, .087, .076], [-.127, .014, .095, .085, .093, .089, .078], [-.105, .014, .094, .083, .092, .092, .072], [-.06, .013, .092, .081, .09, .117, .058], [0, .013, .092, .079, .09, .121, .058], [.03, .013, .092, .078, .09, .115, .058], [.088, .013, .094, .077, .091, .081, .074], [.13, .014, .095, .076, .092, .079, .076], [.185, .014, .089, .06, .086, .063, .066], [.215, .018, .07, .042, .068, .045, .05]],
    sivut: [[-.085, -.03], [-.024, .05]], tuuli: [.034, .084], taka: [-.103, -.064], aukko: .037, siipi: [-.187, .122, .98, .086] },
  fw: { rivit: [[-.215, .03, .08, .084, .082, .108, .06], [-.205, .016, .09, .088, .088, .124, .06], [-.149, .014, .095, .087, .093, .131, .06], [-.05, .013, .092, .084, .09, .135, .06], [.01, .013, .092, .081, .09, .128, .06], [.064, .013, .093, .079, .091, .084, .074], [.108, .014, .095, .077, .092, .08, .076], [.165, .014, .09, .064, .086, .067, .068], [.19, .018, .075, .048, .072, .052, .055]],
    sivut: [[-.17, -.118], [-.11, -.056], [-.05, .03]], tuuli: [.014, .06], taka: [-.215, -.2], aukko: .037, siipi: [-.206, .141, .72, .124] },
  pc: { rivit: [[-.15, .016, .078, .05, .078, .053, .07], [-.09, .012, .086, .058, .084, .061, .074], [-.055, .01, .084, .056, .082, .078, .042], [0, .01, .082, .052, .08, .088, .038], [.04, .01, .082, .05, .08, .068, .045], [.072, .01, .084, .053, .082, .056, .07], [.11, .01, .086, .056, .083, .058, .072], [.165, .01, .078, .032, .075, .035, .062], [.185, .012, .06, .02, .058, .022, .045]],
    sivut: [[-.04, .03]], tuuli: [.012, .06], taka: null, aukko: .028, siipi: [-.142, .083, .92, .056] }
};
/** Kori poikkileikkauksista. Pyöräaukot nostavat helmaa pyörien kohdalla. u = pituus perästä keulaan, v = profiilin osa kuten buggyn korissa. */
function korileikkauksista(K, M) {
  const X = K.rivit, x0 = X[0][0], x1 = X.at(-1)[0], pit = LAATU.tarkka ? 130 : 84, rivi = x => { let i = 0; while (i < X.length - 2 && X[i + 1][0] <= x) i++; const t = rajaa((x - X[i][0]) / (X[i + 1][0] - X[i][0]), 0, 1); return X[i].map((a, n) => lerp(a, X[i + 1][n], t)); };
  const P = [], U = [], I = []; let leveys = 0, rengas = 0;
  const lisaaRengas = (koko, x, u, kesk = null, paaty = false) => { for (const [y, z, w] of koko) { P.push(x, kesk ?? y, kesk == null ? z : 0); U.push(u, paaty ? .29 : w / 8); } leveys = koko.length; return rengas++; };
  const piste = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const leikkaus = x => {
    const l = .006, a = rivi(x - l), b = rivi(x), c = rivi(x + l), q = b.map((w, n) => (a[n] + 2 * w + c[n]) / 4); // pyöristää taitteet
    let y0 = q[1]; if (K.aukko) for (const xp of [M.etu, -M.taka]) { const d = Math.abs(x - xp); if (d < K.aukko) y0 = Math.max(y0, Math.min(q[3] - .004, M.rengas + Math.sqrt(K.aukko ** 2 - d * d))); }
    const n = [[y0, q[2]], [lerp(y0, q[3], .5), q[2] * 1.02], [q[3], q[4]], [q[5] - .002, q[6]], [q[5], 0]], R = [[n[0], 0]];
    for (let i = 1; i < 4; i++) { const e = piste(n[i - 1], n[i], .72), f = piste(n[i], n[i + 1], i === 3 ? .2 : .28); for (let s = 0; s <= 4; s++) { const t = s / 4; R.push([piste(piste(e, n[i], t), piste(n[i], f, t), t), i - .28 + t * .56]); } } R.push([n[4], 4]);
    return [...R.map(([p, w]) => [p[0], p[1], w]), ...R.slice(0, -1).reverse().map(([p, w]) => [p[0], -p[1], 8 - w])];
  };
  const sauma = (a, b) => { for (let j = 0; j < leveys - 1; j++) { const p = a * leveys + j, q = b * leveys + j; I.push(p, q, p + 1, p + 1, q, q + 1); } };
  for (let i = 0; i <= pit; i++) { const x = lerp(x0, x1, i / pit), r = lisaaRengas(leikkaus(x), x, i / pit); if (i) sauma(r - 1, r); }
  for (const [x, u] of [[x0, 0], [x1, 1]]) { const k = leikkaus(x), y = (k[0][0] + k[(k.length - 1) / 2][0]) / 2, a = lisaaRengas(k, x, u, null, true), b = lisaaRengas(k, x + (u ? .003 : -.003), u, y, true); u ? sauma(a, b) : sauma(b, a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Umpikorin maalaus: lasit, valot, raidat, numerot. */
function maalaaKori(K, M, vari, numero) {
  return piirros(1536, 1024, (g, w, h) => {
    const x0 = K.rivit[0][0], pit = K.rivit.at(-1)[0] - x0, X = x => (x - x0) / pit * w, Y = v => h - v / 8 * h, c = new THREE.Color(vari), tumma = '#' + c.clone().multiplyScalar(.36).getHexString(), vaalea = '#fbf6ec', musta = '#0f1216';
    const kuvio = (f, ...p) => { g.fillStyle = f; for (const s of [0, 1]) { g.beginPath(); p.forEach(([x, v], i) => { const y = Y(s ? 8 - v : v); i ? g.lineTo(X(x), y) : g.moveTo(X(x), y); }); g.closePath(); g.fill(); } };
    const pera = x0, keula = x0 + pit, kohta = t => x0 + pit * t; g.fillStyle = vari; g.fillRect(0, 0, w, h);
    kuvio(vaalea, [pera, .62], [kohta(.45), .8], [keula, 1.5], [keula, 2.1], [kohta(.6), 1.15], [pera, .95]); kuvio(tumma, [pera, 0], [keula, 0], [keula, 1.3], [kohta(.45), .66], [pera, .5]);
    kuvio(vaalea, [pera, 3.5], [keula, 3.5], [keula, 4], [pera, 4]); kuvio(tumma, [pera, 3.72], [keula, 3.72], [keula, 4], [pera, 4]); // keskiraita
    for (const [a, b] of K.sivut) kuvio(musta, [a, 2.24], [a + .006, 2.8], [b - .012, 2.8], [b, 2.24]);
    kuvio(musta, [K.tuuli[0], 2.86], [K.tuuli[0], 4], [K.tuuli[1], 4], [K.tuuli[1], 2.5]); if (K.taka) kuvio(musta, [K.taka[0], 2.5], [K.taka[0], 4], [K.taka[1], 4], [K.taka[1], 2.86]);
    kuvio('rgba(190,215,235,.2)', [lerp(...K.tuuli, .2), 3.1], [lerp(...K.tuuli, .2), 3.35], [lerp(...K.tuuli, .85), 3.55], [lerp(...K.tuuli, .85), 3.2]);
    kuvio('#f7f3da', [keula - .024, 1.55], [keula - .03, 2.05], [keula - .008, 2.2], [keula - .007, 1.6]);
    g.fillStyle = vari; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(15,12,10,.5)'; for (const s of [0, 1]) for (const [a, b] of K.sivut) { g.beginPath(); [[a - .003, .3], [a - .003, 2.9], [b + .003, 2.9], [b + .003, .3]].forEach(([x, v], i) => { const y = Y(s ? 8 - v : v); i ? g.lineTo(X(x), y) : g.moveTo(X(x), y); }); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const teksti = (t, x, v, koko, f) => { for (const s of [0, 1]) { g.save(); g.translate(X(x), Y(s ? 8 - v : v)); if (s) g.rotate(Math.PI); g.font = `800 ${koko}px "Saira Condensed","Arial Narrow",Arial`; g.fillStyle = f; g.fillText(t, 0, 0); g.restore(); } };
    const ovi = K.sivut.at(-1)[0]; teksti('PIKKURATA', ovi + .036, 1.62, 62, '#1d1714'); teksti(numero, ovi - .03 - pit * .03, 1.2, 140, vaalea);
    for (const x of [lerp(K.tuuli[1], keula, .45), lerp(K.sivut[0][0], K.tuuli[0], .5)]) { g.save(); g.translate(X(x), Y(4)); g.rotate(-Math.PI / 2); g.font = '800 120px "Saira Condensed","Arial Narrow",Arial'; g.fillStyle = vaalea; g.fillText(numero, 0, 0); g.restore(); }
  });
}
/** Sileä rengas ja puolavanne asfaltille ja kisamatolle. */
function sileaPyora(R, lev, u) {
  const p = new Koonti(), rx = [Math.PI / 2, 0, 0], h = lev / 2, r = R * .69, lathe = l => new THREE.LatheGeometry(l.map(q => new THREE.Vector2(q[0], q[1])), 40);
  p.lisaa('kumi', lathe([[r, -h], [R * .95, -h], [R * .995, -h * .86], [R, 0], [R * .995, h * .86], [R * .95, h], [r, h]]), 0, 0, 0, rx);
  p.lisaa('vanne', lathe([[r, -h], [r * 1.03, -h * 1.02], [r * .93, -h * .7], [r * .93, h * .7], [r * 1.03, h * 1.03], [r * .97, h * 1.05], [r * .9, h * .6]]), 0, 0, 0, rx); p.lisaa('muovi', new THREE.CircleGeometry(r * .94, 28), 0, 0, u * h * .1, u > 0 ? null : [0, Math.PI, 0]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; p.lisaa('vanne', LAATIKKO(r * .78, r * .17, h * .22), Math.cos(a) * r * .52, Math.sin(a) * r * .52, u * h * .62, [0, 0, a]); }
  p.lisaa('vanne', new THREE.CylinderGeometry(r * .24, r * .24, h * .3, 16), 0, 0, u * h * .64, rx); p.lisaa('anod', new THREE.CylinderGeometry(r * .13, r * .13, h * .2, 6), 0, 0, u * h * .85, rx); return p.valmis();
}
/** Matala alusta umpikorin alle. */
function matalaAlusta(M) {
  const k = new Koonti(), l = M.etu + M.taka, kx = (M.etu - M.taka) / 2, le = M.raide * .62; k.lisaa('hiili', LAATIKKO(l * 1.12, .0025, le * 1.35), kx, .0075, 0);
  k.lisaa('musta', LAATIKKO(l * .5, .02, le * .5), kx, .02, le * .36); k.lisaa('alu', new THREE.CylinderGeometry(.014, .014, .04, 20), kx - l * .2, .024, -le * .34, [Math.PI / 2, 0, 0]); k.lisaa('muovi', LAATIKKO(.028, .024, .014), kx + l * .24, .021, -le * .36);
  k.lisaa('muovi', levy(peilaa([[0, 0], [M.leveys * .7, .002], [M.leveys * .62, .016], [0, .024]]), .01), M.keula - .036, .016, 0, [Math.PI / 2, 0, -Math.PI / 2]);
  for (const x of [M.etu, -M.taka]) { k.lisaa('muovi', LAATIKKO(.03, .024, .036), x, .024, 0); for (const u of [-1, 1]) { for (const d of [-.014, .014]) k.tanko('muovi', V3(x + d, .012, u * .02), V3(x + d * .3, .013, u * M.raide * .86), .0024); k.tanko('teras', V3(x, M.rengas, u * .015), V3(x, M.rengas, u * M.raide), .002); k.tanko('anod', V3(x + .012, .018, u * M.raide * .6), V3(x + .012, .046, u * M.raide * .42), .005); } }
  return k.valmis();
}
/** Pienet siivenpidikkeet umpikorille. */
function siivenTuet(K) { const k = new Koonti(), [x, y, , ala] = K.siipi; for (const u of [-1, 1]) k.lisaa('hiili', LAATIKKO(.014, y - ala, .0024), x + .008, (y + ala) / 2 - .004, u * .04); return k.valmis(); }
const mallit = {};
/** Automallin osat. Maastoautot käyttävät samaa alustaa venytettynä omiin mittoihinsa. */
function automalli(M) {
  const id = M.id === 'b2' ? 'b4' : M.id; if (mallit[id]) return mallit[id];
  const K = KORIT[id], tieauto = M.tyyppi === 'rata', b = BUGGY;
  if (id === 'b4') return mallit[id] = { ...b.osat(), siivenPaikka: [-.183, .137, 1] };
  const sx = (M.etu + M.taka) / .285, sy = M.rengas / .042, sa = id === 'sc' ? .92 : sy, sz = M.raide / .108, venytys = new THREE.Matrix4().makeScale(sx, sa, sz).setPosition(M.etu - .15 * sx, 0, 0), ulos = {};
  if (tieauto) { ulos.alusta = matalaAlusta(M); ulos.pyora = {}; for (const [n, l] of [['e', M.rengas * .8], ['t', M.rengas * (id === 'pc' ? 1.25 : .8)]]) for (const u of [-1, 1]) ulos.pyora[n + u] = sileaPyora(M.rengas, l, u); }
  else { const o = b.osat(venytys, sy, id === 'b8' ? 1.12 : 1.25); Object.assign(ulos, o); }
  if (K) {
    const k = new Koonti(); k.lisaa('maali', korileikkauksista(K, M)); const [tx, ty, , to, tw] = K.rivit[0], [ex, ey, , eo, ew] = K.rivit.at(-1); k.lisaa('musta', LAATIKKO(.003, (to - ty) * .34, tw * 1.25), tx - .003, lerp(ty, to, .3), 0); k.lisaa('musta', LAATIKKO(.003, (eo - ey) * .4, ew * 1.2), ex + .003, lerp(ey, eo, .4), 0);
    for (const u of [-1, 1]) { k.lisaa('takavalo', LAATIKKO(.004, (to - ty) * .26, tw * .36), tx - .003, lerp(ty, to, .78), u * tw * .72); if (id === 'sc' || id === 'fw') k.lisaa('etuvalo', LAATIKKO(.004, (eo - ey) * .34, ew * .3), ex + .003, lerp(ey, eo, .8), u * ew * .72); } ulos.kori = k.valmis(); ulos.tolpat = K.siipi ? siivenTuet(K) : {}; ulos.siipi = K.siipi ? b.siipi() : {}; ulos.siivenPaikka = K.siipi ? [K.siipi[0], K.siipi[1], K.siipi[2]] : [0, 0, 1];
    if (id === 'sc') { // putkipuskurit ja roiskeläpät
      const p = new Koonti(), l = M.leveys * .78; for (const [x, e] of [[M.keula - .004, 1], [-M.pera + .004, -1]]) { for (const y of [.056, .082]) { p.tanko('muovi', V3(x, y, -l), V3(x, y, l), .0055); for (const u of [-1, 1]) { p.tanko('muovi', V3(x, y, u * l), V3(x - e * .03, y, u * l * 1.13), .0055); p.lisaa('muovi', new THREE.SphereGeometry(.0055, 10, 8), x, y, u * l); } } for (const u of [-.6, -.2, .2, .6]) p.tanko('muovi', V3(x, .056, u * l), V3(x, .082, u * l), .0045); p.lisaa('muovi', LAATIKKO(.05, .006, l), x - e * .028, .05, 0); }
      for (const u of [-1, 1]) p.lisaa('muovi', LAATIKKO(.003, .05, .05), -M.taka - .072, .055, u * .118); for (const [n, g] of Object.entries(p.valmis())) ulos.kori[n] = g;
    }
  } else ulos.siivenPaikka = [-.183 * sx + M.etu - .15 * sx, .137 * sy, 1.2];
  return mallit[id] = ulos;
}
const BUGGY = (() => {
  const osat = (venytys = null, pyoraKoko = 1, leveys = 1) => {
  const k = new Koonti();
  // Pohjalevy, keulan puskuri ja sivukaiteet
  const pohja = levy(peilaa([[0, -.165], [.02, -.163], [.03, -.13], [.052, -.085], [.056, .05], [.036, .105], [.026, .165], [0, .17]]), .003, [[0, .13, .003], [0, .1, .003], [.02, -.1, .003], [-.02, -.1, .003]]);
  k.lisaa('alu', pohja, 0, .0205, 0, [Math.PI / 2, 0, Math.PI / 2]);
  k.lisaa('muovi', levy(peilaa([[0, .0], [.05, .004], [.056, .012], [.05, .024], [.03, .034], [0, .036]]), .007), .185, .024, 0, [Math.PI / 2, 0, -Math.PI / 2]);
  for (const u of [-1, 1]) k.lisaa('muovi', LAATIKKO(.13, .014, .004), -.015, .026, u * .056, [u * .35, 0, 0]);
  // Kuorma, joka näkyy korin alta: akku ja moottori
  k.lisaa('musta', LAATIKKO(.13, .022, .044), 0, .033, 0);
  for (const [x0, e] of [[.15, 1], [-.135, -1]]) {
    const x = x0 - e * .004;
    // Vaihdelaatikko, torni, ruuvit
    k.lisaa('muovi', new THREE.CapsuleGeometry(.017, .02, 4, 12), x - e * .008, .041, 0, [Math.PI / 2, 0, 0]); k.lisaa('muovi', LAATIKKO(.042, .026, .032), x - e * .012, .036, 0); k.lisaa('muovi', LAATIKKO(.03, .012, .052), x, .031, 0);
    const torni = levy(peilaa([[0, .05], [.016, .046], [.022, .056], [.03, .072], [.045, .092], [.0475, .1], [.044, .107], [.034, .107], [.024, .094], [.012, .087], [0, .086]]), .0034, [[.04, .1, .0016], [-.04, .1, .0016], [.033, .092, .0014], [-.033, .092, .0014], [0, .073, .0055], [.013, .062, .002], [-.013, .062, .002]]);
    k.lisaa('hiili', torni, x + e * .013, 0, 0, [0, Math.PI / 2, 0]);
    for (const u of [-1, 1]) {
      const T = x + e * .021;
      // Alatukivarsi: kolmio, jossa vahvikkeet ja aukot
      const varsi = new THREE.Shape([[0, -.021], [.012, -.022], [.056, -.0085], [.058, .0085], [.012, .022], [0, .021]].map(q => new THREE.Vector2(...q)));
      for (const r of [[[.008, -.014], [.022, -.0125], [.022, -.002], [.008, -.002]], [[.008, .002], [.022, .002], [.022, .0125], [.008, .014]], [[.026, -.0115], [.041, -.008], [.041, .008], [.026, .0115]]]) varsi.holes.push(new THREE.Path(r.map(q => new THREE.Vector2(...q))));
      const vg = new THREE.ExtrudeGeometry(varsi, { depth: .005, bevelEnabled: true, bevelThickness: .0012, bevelSize: .0012, bevelSegments: 2 }); vg.rotateX(Math.PI / 2);
      k.lisaa('muovi', vg, x, .033, u * .03, [0, u > 0 ? -Math.PI / 2 : Math.PI / 2, 0]);
      k.tanko('teras', V3(x - .026, .0305, u * .029), V3(x + .026, .0305, u * .029), .0016); k.tanko('teras', V3(x - .013, .031, u * .087), V3(x + .013, .031, u * .087), .0016);
      // Olkatappi ja napa
      k.lisaa('muovi', LAATIKKO(.017, .034, .009), x0, .043, u * .0885); k.lisaa('alu', new THREE.CylinderGeometry(.0085, .0085, .006, 18), x0, .042, u * .0935, [Math.PI / 2, 0, 0]);
      // Ylätanko nivelpäineen, vetoakseli
      const ya = V3(x + e * .004, .057, u * .027), yb = V3(x0 - e * .006, .059, u * .087); k.tanko('teras', V3().lerpVectors(ya, yb, .2), V3().lerpVectors(ya, yb, .8), .0018); k.lisaa('teras', new THREE.CylinderGeometry(.0028, .0028, .007, 6), ...V3().lerpVectors(ya, yb, .5).toArray(), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3().subVectors(yb, ya).normalize()));
      for (const [p, q] of [[ya, .22], [yb, .78]]) { k.tanko('muovi', p, V3().lerpVectors(ya, yb, q), .0029, .0026, 10); k.lisaa('muovi', new THREE.SphereGeometry(.0044, 10, 8), p.x, p.y, p.z); k.lisaa('teras', new THREE.CylinderGeometry(.0016, .0016, .011, 8), p.x, p.y - .001, p.z); }
      k.tanko('teras', V3(x - e * .004, .042, u * .018), V3(x0, .042, u * .09), .0026); k.lisaa('musta', new THREE.SphereGeometry(.0058, 12, 8), x - e * .004, .042, u * .02);
      if (e > 0) { const oa = V3(x - .02, .05, u * .014), ob = V3(x0 - .017, .05, u * .084); k.tanko('teras', oa, ob, .0016); for (const p of [oa, ob]) k.lisaa('muovi', new THREE.SphereGeometry(.0042, 10, 8), p.x, p.y, p.z); k.lisaa('alu', LAATIKKO(.017, .003, .006), x0 - .011, .049, u * .0865); }
      // Iskari: runko, urat, anodisoidut renkaat, kierrejousi, varsi ja alakuppi
      const yla = V3(T, .1015, u * .04), ala = V3(T, .035, u * .0725), d = V3().subVectors(ala, yla), kohta = t => V3().lerpVectors(yla, ala, t), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()), kehä = (aine, t, r, kork, s = 18) => k.lisaa(aine, new THREE.CylinderGeometry(r, r, kork, s), ...kohta(t).toArray(), q);
      k.tanko('kulta', kohta(.5), kohta(.95), .0017); k.tanko('alu', kohta(.05), kohta(.52), .0074, .0074, 20); for (let i = 0; i < 6; i++) kehä('alu', .19 + i * .045, .0079, .0011, 20);
      kehä('anod', .06, .0082, .0065, 20); kehä('anod', .03, .0062, .004, 6); kehä('anod', .46, .0094, .0042, 22); kehä('musta', .52, .007, .003);
      k.lisaa('muovi', new THREE.SphereGeometry(.0052, 12, 10), yla.x, yla.y, yla.z); k.tanko('teras', V3(x + e * .012, yla.y, yla.z), V3(T + e * .006, yla.y, yla.z), .0019); k.lisaa('teras', new THREE.CylinderGeometry(.0034, .0034, .003, 6), T + e * .0065, yla.y, yla.z, [0, 0, Math.PI / 2]);
      kehä('musta', .885, .0092, .0022, 20); k.tanko('muovi', kohta(.89), ala, .0034, .003, 10); k.lisaa('muovi', new THREE.SphereGeometry(.0046, 10, 8), ala.x, ala.y, ala.z); k.tanko('teras', V3(x + e * .005, ala.y, ala.z), V3(T + e * .005, ala.y, ala.z), .0017);
      const n1 = V3(-d.y, d.x, 0).lengthSq() ? V3(1, 0, 0) : V3(1, 0, 0), n2 = V3().crossVectors(d, n1).normalize(), kier = 6.5; class Kierre extends THREE.Curve { getPoint(t, o = V3()) { const a = t * kier * Math.PI * 2; return o.copy(kohta(.485 + t * .385)).addScaledVector(n1, Math.cos(a) * .0083).addScaledVector(n2, Math.sin(a) * .0083); } }
      k.lisaa('jousi', new THREE.TubeGeometry(new Kierre(), 84, .00095, 6));
    }
  }
  // Siiven telineet
  const tolpat = new Koonti(); for (const u of [-1, 1]) tolpat.lisaa('hiili', levy([[-.004, 0], [.012, 0], [-.006, .03], [-.012, .0405], [-.034, .0425], [-.034, .038], [-.018, .034]], .0026), -.16, .083, u * .017);
  // Korin tapit ja antenniputki
  const kori = new Koonti(); kori.lisaa('maali', korimuoto()); for (const [x, y] of [[.128, .049], [-.128, .068]]) { kori.lisaa('muovi', new THREE.CylinderGeometry(.0026, .0026, .013, 10), x, y + .004, 0); kori.lisaa('teras', new THREE.TorusGeometry(.0042, .0007, 5, 14), x + .003, y + .0035, 0, [Math.PI / 2, 0, 0]); kori.lisaa('muovi', new THREE.CylinderGeometry(.0055, .0055, .0014, 14), x, y + .001, 0); }
  kori.tanko('muovi', V3(-.07, .06, -.03), V3(-.082, .19, -.036), .0011, .0007, 6);
  // Pyörät: leveys etu/taka, puoli
  const pyora = (lev, u) => {
    const p = new Koonti(), rx = [Math.PI / 2, 0, 0], lathe = (l, s) => new THREE.LatheGeometry(l.map(q => new THREE.Vector2(q[0], q[1])), s), h = lev / 2;
    p.lisaa('kumi', lathe([[.0275, -h], [.031, -h * 1.03], [.0365, -h * .98], [.0392, -h * .86], [.0402, -h * .6], [.0405, 0], [.0402, h * .6], [.0392, h * .86], [.0365, h * .98], [.031, h * 1.03], [.0275, h]], 40), 0, 0, 0, rx);
    const sivu = new THREE.RingGeometry(.0292, .0366, 48, 1), uv = sivu.attributes.uv, q = sivu.attributes.position; for (let i = 0; i < q.count; i++) uv.setXY(i, .5 + q.getX(i) / .0366 / 2 * .985, .5 + q.getY(i) / .0366 / 2 * .985); p.lisaa('kylki', sivu, 0, 0, u * (h * 1.035), u > 0 ? null : [0, Math.PI, 0]);
    // Lautasvanne: reunus, kupera levy ja navan syvennys
    p.lisaa('vanne', lathe([[.0052, h * .62], [.0085, h * .66], [.01, h * .8], [.0145, h * .87], [.023, h * .84], [.0262, h * .78], [.0272, h * .9], [.0283, h * 1.05], [.0292, h * 1.04], [.0292, h * .5], [.0275, h * .5]].map(([r, z]) => [r, z * u]), 48), 0, 0, 0, rx);
    p.lisaa('vanne', lathe([[.0275, -h], [.0288, -h * 1.02], [.0255, -h * .8], [.0255, h * .5]].map(([r, z]) => [r, z * u]), 36), 0, 0, 0, rx); p.lisaa('muovi', new THREE.CircleGeometry(.0256, 28), 0, 0, -u * h * .05, u > 0 ? [0, Math.PI, 0] : null);
    p.lisaa('teras', new THREE.CylinderGeometry(.002, .002, h * .5, 10), 0, 0, u * h * .82, rx); p.lisaa('anod', new THREE.CylinderGeometry(.0048, .0048, .0045, 6), 0, 0, u * h * .76, rx); p.lisaa('anod', new THREE.CylinderGeometry(.0062, .0062, .0012, 20), 0, 0, u * h * .67, rx);
    return p.valmis(pyoraKoko === 1 ? null : new THREE.Matrix4().makeScale(pyoraKoko, pyoraKoko, 1));
  };
  const P = {}; for (const [n, l] of [['e', .033 * leveys], ['t', .042 * leveys]]) for (const u of [-1, 1]) P[n + u] = pyora(l, u);
  return { alusta: k.valmis(venytys), kori: kori.valmis(venytys), siipi: siipi(), tolpat: tolpat.valmis(venytys), pyora: P };
  };
  const siipi = () => {
  // Siipi: kovera profiili ja takareunan koroke
  const siipi = new Koonti(); {
    const C = 20, L = 24, P = [], U = [], I = [], prof = t => [-.04 + t * .08, .007 * (2 * t - 1) ** 2 - .006 + Math.max(0, .16 - t) * .075 + (t > .9 ? -(t - .9) * .03 : 0)];
    for (const paksu of [0, 1]) for (let i = 0; i <= C; i++) for (let j = 0; j <= L; j++) { const [x, y] = prof(i / C), z = (j / L - .5) * .178, reuna = Math.max(0, Math.abs(j / L - .5) - .43) * .09; P.push(x, y + reuna - paksu * .0016, z); U.push(j / L, i / C); }
    const n = (C + 1) * (L + 1); for (let i = 0; i < C; i++) for (let j = 0; j < L; j++) { const q = i * (L + 1) + j; I.push(q, q + 1, q + L + 1, q + 1, q + L + 2, q + L + 1, n + q, n + q + L + 1, n + q + 1, n + q + 1, n + q + L + 1, n + q + L + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); siipi.lisaa('kuva', g);
    for (const u of [-1, 1]) siipi.lisaa('paaty', levy([[-.05, -.008], [-.036, -.017], [.022, -.017], [.046, -.004], [.047, .004], [.03, .012], [-.022, .02], [-.05, .021]], .0016), 0, .002, u * .0895);
    siipi.lisaa('musta', LAATIKKO(.034, .0016, .046), 0, -.0095, 0);
  }
    return siipi.valmis();
  };
  return { osat, siipi };
})();
const NASTAT = (() => { // pienet kartiot renkaan pinnassa, eteen ja taakse omat
  const tee = lev => { const kpl = 58, rivi = Math.round(lev / .0036), M = [], A = new THREE.Object3D(); for (let w = 0; w < rivi; w++) for (let q = 0; q < kpl; q++) { const a = (q + (w % 2) * .5) / kpl * Math.PI * 2, z = (w - (rivi - 1) / 2) / rivi * lev * .98, r = .0416 - Math.max(0, Math.abs(z) / lev - .36) * .012; A.position.set(Math.cos(a) * r, Math.sin(a) * r, z); A.rotation.set(0, 0, a - Math.PI / 2); A.updateMatrix(); M.push(A.matrix.clone()); } return M; };
  return { muoto: new THREE.CylinderGeometry(.00065, .00115, .0028, 5, 1), aine: new THREE.MeshStandardMaterial({ color: '#191919', roughness: .95 }), e: tee(.033), t: tee(.042) };
})();
const VARJOSTAVAT = new Set(['maali', 'kuva', 'paaty', 'hiili', 'muovi', 'kumi', 'vanne', 'alu', 'musta']); // pienet osat eivät erotu varjossa
/** Kuvan laadun vaihto: nastat, lakka ja varjojen tarkkuus heti, pintojen tarkkuus radan rakennuksessa. */
function asetaLaatu(v) { LAATU.maarita(v); for (const n of pinni.lista) n.visible = LAATU.tarkka; if (!pinni.lakka) return; pinni.lakka.clearcoat = LAATU.tarkka ? 1 : 0; pinni.lakka.roughness = LAATU.tarkka ? .42 : .2; pinni.lakka.needsUpdate = true; }
/** tarkka = nastat ja lakkapinta. haamu = läpikuultava auto omasta ennätyksestä. */
function teeAuto(haamu, vari = '#f0690c', numero = '8', tarkka = !haamu, M = AUTOT[0]) {
  const osat = automalli(M), K = KORIT[M.id];
  const kaikki = new THREE.Group(), kori = new THREE.Group(), siipi = new THREE.Group(), telineet = new THREE.Group(), pyorat = [], omat = [], omatNastat = []; kaikki.add(kori); kori.add(siipi, telineet);
  const hm = haamu && new THREE.MeshBasicMaterial({ color: '#2f7fd0', transparent: true, opacity: .3, depthWrite: false }), aine = { ...AINEET };
  if (!haamu) {
    const kuva = K ? maalaaKori(K, M, vari, numero) : maalaa(vari, numero, M.luokka.split(',')[0]), sk = siipiKuva(vari); aine.maali = tarkka ? new THREE.MeshPhysicalMaterial({ map: kuva, roughness: .42, metalness: .08, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: kuva, roughness: .2, metalness: .05, side: THREE.DoubleSide });
    aine.kuva = new THREE.MeshStandardMaterial({ map: sk, roughness: .24 }); aine.paaty = new THREE.MeshStandardMaterial({ color: vari, roughness: .26 }); omat.push(aine.maali, aine.kuva, aine.paaty); if (tarkka) pinni.lakka = aine.maali;
  } else omat.push(hm);
  const pane = (ryhma, mihin) => { for (const [n, g] of Object.entries(ryhma)) { const o = lisaa(g, hm || aine[n], 0, 0, 0, mihin); o.castShadow = !haamu && VARJOSTAVAT.has(n); o.receiveShadow = !haamu && n !== 'kylki'; } };
  const [sx, sy, sk] = osat.siivenPaikka; pane(osat.alusta, kori); pane(osat.kori, kori); siipi.position.set(sx, sy, 0); siipi.rotation.z = .1; siipi.scale.set(M.tyyppi === 'rata' ? sk * .6 : sk, sk, sk); pane(osat.siipi, siipi); pane(osat.tolpat, telineet);
  for (const [x, e] of [[M.etu, 1], [-M.taka, -1]]) for (const u of [-1, 1]) {
    const napa = new THREE.Group(), pyora = new THREE.Group(); napa.position.set(x, M.rengas, u * M.raide); napa.add(pyora); kaikki.add(napa); pane(osat.pyora[(e > 0 ? 'e' : 't') + u], pyora);
    if (tarkka && M.tyyppi !== 'rata') { const L = e > 0 ? NASTAT.e : NASTAT.t, k = M.rengas / .042, n = new THREE.InstancedMesh(NASTAT.muoto, NASTAT.aine, L.length); L.forEach((m, i) => n.setMatrixAt(i, m)); n.scale.set(k, k, k === 1 ? 1 : M.id === 'b8' ? 1.12 : 1.25); omatNastat.push(n); n.visible = LAATU.tarkka; pyora.add(n); pinni.lista.push(n); }
    pyorat.push({ napa, pyora, etu: e > 0, u });
  }
  const varjo = haamu ? null : lisaa(kosketusvarjo.muoto, kosketusvarjo.pinta, 0, .001, 0, kaikki); if (varjo) { varjo.rotation.x = -Math.PI / 2; varjo.renderOrder = 1; varjo.scale.set((M.keula + M.pera) / .39, M.leveys / .115, 1); varjo.position.x = (M.keula - M.pera) / 2; }
  S.add(kaikki); kaikki.rotation.order = 'YZX';
  return { kaikki, varjo, kori, pyorat, siipi, tolpat: [telineet], jousi: 0, jousiV: 0, poista() { S.remove(kaikki); if (omatNastat.length) pinni.lista = pinni.lista.filter(n => !omatNastat.includes(n)); if (pinni.lakka === aine.maali) pinni.lakka = null; for (const m of omat) { m.map?.dispose(); m.dispose(); } } };
}
const teeVastustaja = (vari, numero, M = AUTOT[asetus.auto]) => teeAuto(false, vari, numero, false, M);
