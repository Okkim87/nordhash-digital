'use strict';
/* Apurit, radat ja auton fysiikka. Ei riipu kuvasta: samaa koodia käyttävät pelaaja, vastustajat ja testit. */
const $ = id => document.getElementById(id);
const rajaa = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const kulma = a => Math.atan2(Math.sin(a), Math.cos(a));
const muisti = {
  lue(k, oletus) { try { return JSON.parse(localStorage.getItem('pikkurata.' + k)) ?? oletus; } catch { return oletus; } },
  kirjoita(k, v) { try { localStorage.setItem('pikkurata.' + k, JSON.stringify(v)); } catch { /* tallennus ei käytössä */ } },
  poista(k) { try { localStorage.removeItem('pikkurata.' + k); } catch { /* sama */ } }
};

/* ------------------------------------------------------------------ PINNAT JA RADAT
   Radan tyyppi 'rata' on tasainen kisarata, muut ovat maastoratoja. Järjestystä ei saa muuttaa: nettipeli käyttää radan numeroa.
   pito = kitkakerroin, B = kuinka jyrkästi pito löytyy (pieni = liukuu laveasti), muhku = epätasaisuus metreinä */
const PINNAT = {
  matto: { nimi: 'Matto', pito: 1.75, B: 6.5, vierinta: .5, muhku: 0, kulutus: 1 },
  sora: { nimi: 'Sora', pito: 1.15, B: 4.8, vierinta: .9, muhku: .0035, kulutus: 1.6 },
  lumi: { nimi: 'Lumi', pito: .74, B: 4.4, vierinta: 1.0, muhku: .002, kulutus: .6 },
  asfaltti: { nimi: 'Asfaltti', pito: 1.55, B: 7, vierinta: .45, muhku: 0, kulutus: 1.2 },
  savi: { nimi: 'Savi', pito: 1.42, B: 5.6, vierinta: .7, muhku: .0012, kulutus: 1.1 },
  nurmi: { nimi: 'Tekonurmi', pito: 1.38, B: 5.2, vierinta: 1.1, muhku: .002, kulutus: .9 }
};
/* Keskilinja on murtoviiva [x, z, pyöristyssäde], mitat metrejä.
   hypyt: [x, z, nousu, tasanne, lasku, korkeus], aallot: [x, z, kpl, väli, korkeus] */
const RADAT = [
  { id: 'sali', nimi: 'Liikuntasali', pinta: 'matto', puoli: 1.2, viiva: [-1, 6.74], kerroin: 1.07,
    kulmat: [[-11, 6.3, 1.9], [11, 6.3, 2.4], [11, 1.6, 3], [10, -1, 3], [11, -3.6, 3], [11, -6.3, 2], [6.6, -6.3, 2.1], [6.6, 2.5, 2.1], [2.4, 2.5, 2.1], [2.4, -6.3, 2.1], [-11, -6.3, 1.8], [-11, -2.6, 1.8], [-1.8, -2.6, 1.9], [-1.8, 1.4, 1.9], [-5.2, 1.4, 3], [-7.4, 2.4, 3], [-11, 2.4, 1.9]],
    hypyt: [[-1.3, -6.74, 1.5, 1.5, 1.7, .30], [7.06, -3.4, .9, .25, .9, .13], [7.06, -1, .9, .25, .9, .13], [-9, -2.8, 1.1, .3, 1.3, .19]] },
  { id: 'kerho', nimi: 'Kerhohalli', pinta: 'matto', puoli: 1.2, viiva: [0, 6.7],
    kulmat: [[-12, 6.7, 2], [12, 6.7, 3], [12, 2.4, 1.2], [4, 2.4, 2], [4, -1.8, 2], [12, -1.8, 2.1], [12, -6.7, 2.4], [-2, -6.7, 2.1], [-2, 2.4, 2.1], [-6.4, 2.4, 2.1], [-6.4, -6.7, 2.1], [-12, -6.7, 2.1]].map((k, i) => i === 1 ? [12, 6.7, 2] : i === 2 ? [12, 2.4, 2] : k),
    hypyt: [[7.5, -6.7, 1.6, 1.8, 1.8, .33], [-6.4, 0, .9, .3, 1, .15], [-6.4, -2.5, .9, .3, 1, .15]] },
  { id: 'monttu', nimi: 'Soramonttu', pinta: 'sora', puoli: 1.5, viiva: [-3, 9],
    kulmat: [[-16, 9, 2.6], [16, 9, 3.6], [16, -9, 2.7], [10.5, -9, 2.7], [10.5, 3.5, 2.7], [5, 3.5, 2.7], [5, -4, 2.5], [0, -9, 3], [-16, -9, 2.6], [-16, -3.5, 2.6], [-4, -2.5, 2.4], [-4, 3.2, 2.4], [-16, 3.2, 2.6]],
    hypyt: [[-3.5, -9, 2, 2, 2.6, .42], [10.5, -4.6, 1.3, .4, 1.5, .24], [-6.6, 3.2, 1.2, .5, 1.5, .2]], aallot: [[16, 4.5, 6, .75, .035]] },
  { id: 'metsa', nimi: 'Metsärata', pinta: 'sora', puoli: 1.5, viiva: [-7, 8.5],
    kulmat: [[-16, 8.5, 3], [4, 8.5, 3.5], [8, 5, 3], [16, 7, 3], [16, -8.5, 3.4], [9, -8.5, 2.8], [9, 0, 2.8], [2, 1.5, 2.8], [0, -5, 3], [-6, -8.5, 3], [-16, -8.5, 3], [-16, -2, 2.8], [-6.5, -1.5, 2.4], [-7.5, 3.8, 2.2], [-16, 3, 2.2]],
    hypyt: [[16, 2.5, 1.8, 1.4, 2.2, .36], [-14.8, -1.95, 1.2, .3, 1.5, .2]], aallot: [[9, -5.2, 5, .8, .03]] },
  { id: 'jaa', nimi: 'Järven jää', pinta: 'lumi', puoli: 1.8, viiva: [-2, 9],
    kulmat: [[-17, 9, 2.7], [17, 9, 5], [17, -9, 4.2], [8, -9, 4.2], [8, 1, 4.2], [-1, 1, 4.2], [-1, -9, 4.2], [-17, -9, 2.6], [-9, 0, 3], [-17, 4, 3.2]],
    hypyt: [[17, 1.5, 2, 1, 2.6, .26]] },
  { id: 'piha', nimi: 'Lumipujottelu', pinta: 'lumi', puoli: 1.5, viiva: [-3, 7.5],
    kulmat: [[-14, 7.5, 2.5], [14, 7.5, 3], [14, -7.5, 2.7], [8.5, -7.5, 2.7], [8.5, 2, 2.7], [3, 2, 2.7], [3, -7.5, 2.7], [-3, -7.5, 2.7], [-3, 2, 2.7], [-8.5, 2, 2.7], [-8.5, -7.5, 2.7], [-14, -7.5, 2.7]],
    hypyt: [[14, 3, 1.6, .6, 2, .24], [-14, -3, 1.6, .6, 2, .24]] },
  { id: 'sprintti', nimi: 'Hallisprintti', pinta: 'matto', tyyppi: 'rata', puoli: 1.3, viiva: [-2, 6.7],
    kulmat: [[-12, 6.7, 2.1], [12, 6.7, 2.8], [12, -6.7, 2.4], [6.6, -6.7, 2.4], [6.6, 2.5, 2.2], [1.6, 2.5, 2.2], [-1.6, -6.7, 2.6], [-12, -6.7, 2.1], [-12, -2.2, 2.1], [-3.8, -2.2, 2.1], [-3.8, 2.3, 2.1], [-12, 2.3, 2.1]] },
  { id: 'satama', nimi: 'Satamarata', pinta: 'asfaltti', tyyppi: 'rata', puoli: 1.7, viiva: [-4, 10],
    kulmat: [[-19, 10, 3.2], [19, 10, 5.5], [19, -10, 5], [9.5, -10, 3.8], [12, 3.5, 3.2], [3.5, 4.5, 3.4], [1, -4, 5], [-3, -10, 4], [-19, -10, 3.4], [-19, -3, 3.2], [-6, -2.6, 3], [-6.5, 4, 3], [-19, 3.4, 3.2]] },
  { id: 'lentokentta', nimi: 'Lentokenttä', pinta: 'asfaltti', tyyppi: 'rata', puoli: 1.9, viiva: [-2, 10],
    kulmat: [[-19, 10, 5], [19, 10, 3.8], [19, 1.8, 3.8], [7, 1, 2.3], [7, -4, 2.3], [19, -3.6, 3], [19, -10, 3], [2, -10, 5], [-4, 1.5, 4], [-10, 1.5, 4], [-12, -8.5, 3], [-19, -8.5, 3]] },
  { id: 'savi', nimi: 'Savihalli', pinta: 'savi', tyyppi: 'maasto', puoli: 1.35, viiva: [-3, 6.6],
    kulmat: [[-12, 6.6, 2.2], [12, 6.6, 2.4], [12, 2, 2.2], [2.2, 2, 2.2], [2.2, -2.4, 2.1], [12, -2.4, 2], [12, -6.6, 2], [-3, -6.6, 2.3], [-3, 2, 2.4], [-7.6, 2, 2.2], [-7.6, -6.6, 2.2], [-12, -6.6, 2.2]],
    hypyt: [[9.6, 2, 1.5, .6, 1.8, .2], [9, -6.6, 1.3, .3, 1.5, .17], [5.4, -6.6, 1.3, .3, 1.5, .17], [-3, -4, 1, .3, 1.3, .12]], aallot: [[-12, -3, 6, .7, .03]] },
  { id: 'nurmi', nimi: 'Nurmikenttä', pinta: 'nurmi', tyyppi: 'maasto', puoli: 1.6, viiva: [-4, 9.5],
    kulmat: [[-18, 9.5, 3], [18, 9.5, 3], [18, 3.4, 3], [8, 3.2, 2.6], [3.5, -0.6, 2.4], [8, -4, 2.6], [18, -3, 3], [18, -9.8, 3], [-2, -9.8, 3.6], [-5, 3.8, 3.2], [-11, 3.8, 3], [-11, -9.8, 3], [-18, -9.8, 3]],
    hypyt: [[1, 9.5, 2.2, 1.6, 3, .3], [11.5, -9.8, 1.7, .5, 2, .2], [7, -9.8, 1.7, .5, 2, .2], [-18, -5, 1.8, 1, 2.6, .22]] },
  { id: 'iso', nimi: 'Iso monttu', pinta: 'sora', tyyppi: 'maasto', puoli: 1.9, viiva: [-5, 10],
    kulmat: [[-19, 10, 3.4], [19, 10, 4.5], [19, -10, 4.2], [10, -10, 4], [8, 3.8, 3.6], [-1, 3.8, 3.6], [-1, -10, 3.8], [-19, -10, 3.6], [-19, -3, 3.4], [-8, -2.4, 2.8], [-8, 3.6, 2.7], [-19, 3.2, 3.2]],
    hypyt: [[-1, 10, 2.8, 2.4, 3.6, .42], [19, 4.5, 2, .6, 2.6, .24], [-4.5, -10, 2.2, 1.4, 3, .3]], aallot: [[9.2, -4.6, 6, .9, .045]] }
];
const VALI = 0.1;
let RATATIETO, PINTA, PUOLI, RATA, TAN, KAAR, KORK, N, DS, PITUUS;
const mod = i => ((i % N) + N) % N;
function teeKeskilinja(kulmat) {
  const pts = [], n = kulmat.length;
  for (let i = 0; i < n; i++) {
    const [ax, az] = kulmat[(i + n - 1) % n], [bx, bz, r] = kulmat[i], [cx, cz] = kulmat[(i + 1) % n];
    const l1 = Math.hypot(ax - bx, az - bz), l2 = Math.hypot(cx - bx, cz - bz);
    const u = [(ax - bx) / l1, (az - bz) / l1], v = [(cx - bx) / l2, (cz - bz) / l2];
    const puolikas = Math.acos(rajaa(u[0] * v[0] + u[1] * v[1], -1, 1)) / 2;
    const d = r / Math.tan(puolikas), kesk = r / Math.sin(puolikas), bl = Math.hypot(u[0] + v[0], u[1] + v[1]);
    const ox = bx + (u[0] + v[0]) / bl * kesk, oz = bz + (u[1] + v[1]) / bl * kesk;
    const a0 = Math.atan2(bz + u[1] * d - oz, bx + u[0] * d - ox), a1 = Math.atan2(bz + v[1] * d - oz, bx + v[0] * d - ox);
    const da = kulma(a1 - a0), m = Math.max(2, Math.ceil(Math.abs(da) * r / 0.05));
    for (let k = 0; k <= m; k++) pts.push([ox + r * Math.cos(a0 + da * k / m), oz + r * Math.sin(a0 + da * k / m)]);
  }
  const kum = [0]; // tasaväliset näytteet
  for (let i = 1; i <= pts.length; i++) { const p = pts[i - 1], q = pts[i % pts.length]; kum.push(kum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const pituus = kum[pts.length], m = Math.round(pituus / VALI), ulos = [];
  for (let i = 0, j = 0; i < m; i++) {
    const s = i * pituus / m; while (kum[j + 1] <= s) j++;
    const p = pts[j], q = pts[(j + 1) % pts.length], t = (s - kum[j]) / (kum[j + 1] - kum[j]);
    ulos.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
  }
  return { ulos, pituus };
}
const lahin = (x, z, r = RATA) => { let p = 0, pd = 1e9; r.forEach((q, i) => { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < pd) { pd = d; p = i; } }); return p; };
/** Ottaa radan käyttöön: laskee keskilinjan, suunnat, kaarevuuden ja korkeudet. */
function asetaRata(nro) {
  const t = RATATIETO = RADAT[nro], k = t.kerroin ?? 1; PINTA = PINNAT[t.pinta]; PUOLI = t.puoli;
  const { ulos: raaka, pituus } = teeKeskilinja(t.kulmat.map(q => q.map(v => v * k)));
  const alku = lahin(...t.viiva, raaka); // indeksi 0 on maaliviivalla
  RATA = raaka.map((_, i) => raaka[(i + alku) % raaka.length]); N = RATA.length; PITUUS = pituus; DS = pituus / N;
  TAN = RATA.map((_, i) => { const a = RATA[mod(i - 1)], b = RATA[mod(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  KAAR = TAN.map((_, i) => { const a = TAN[mod(i - 4)], b = TAN[mod(i + 4)]; return kulma(Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0])) / (8 * DS); });
  KORK = new Float64Array(N);
  if (PINTA.muhku) for (let i = 0; i < N; i++) { const w = i / N * 2 * Math.PI, hal = Math.min(1, i / 60, (N - i) / 60); KORK[i] = PINTA.muhku * hal * (1.4 + Math.sin(w * Math.round(PITUUS / 1.7)) * .7 + Math.sin(w * Math.round(PITUUS / 1.13) + 2) * .7); }
  for (const [x, z, n, ta, l, h] of t.hypyt ?? []) {
    const i0 = lahin(x, z), m = Math.ceil((n + ta + l) / DS);
    for (let q = 0; q <= m; q++) { const s = q * DS; KORK[mod(i0 + q)] += h * (s < n ? (s / n) ** 1.4 : s < n + ta ? 1 : Math.max(0, .5 + .5 * Math.cos(Math.PI * Math.min(1, (s - n - ta) / l)))); }
  }
  for (const [x, z, kpl, v, h] of t.aallot ?? []) { const i0 = lahin(x, z), m = Math.round(kpl * v / DS); for (let q = 0; q <= m; q++) KORK[mod(i0 + q)] += h * (.5 - .5 * Math.cos(q * DS / v * 2 * Math.PI)); }
}
/** Lähin kohta keskilinjalla indeksin i ympäriltä: indeksi, osuus, sivupoikkeama, suunta ja korkeus. */
function projisoi(x, z, i, ikkuna, ulos) {
  let p = i, pd = 1e9;
  for (let k = -ikkuna; k <= ikkuna; k++) { const j = mod(i + k), q = RATA[j], d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < pd) { pd = d; p = j; } }
  const q = RATA[p], t = TAN[p], f = rajaa(((x - q[0]) * t[0] + (z - q[1]) * t[1]) / DS, -.5, .5);
  const a = f < 0 ? mod(p - 1) : p, g = f < 0 ? f + 1 : f, b = mod(a + 1);
  let tx = lerp(TAN[a][0], TAN[b][0], g), tz = lerp(TAN[a][1], TAN[b][1], g); const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  const cx = lerp(RATA[a][0], RATA[b][0], g), cz = lerp(RATA[a][1], RATA[b][1], g);
  ulos.i = p; ulos.s = a + g; ulos.tx = tx; ulos.tz = tz; ulos.sivu = (x - cx) * -tz + (z - cz) * tx;
  ulos.h = lerp(KORK[a], KORK[b], g); ulos.kalt = (KORK[b] - KORK[a]) / DS;
  return ulos;
}

/* ------------------------------------------------------------------ AUTO
   Polkupyörämalli: etu- ja taka-akselin renkaat luistavat erikseen, paino siirtyy
   kaasulla ja jarrulla, ja veto syö sivupitoa. psi kasvaa oikealle käännyttäessä. */
const G = 9.81, C = 1.45;
/* Mitat metrejä ja kiloja. etu ja taka = akselin etäisyys painopisteestä, painop = painopisteen korkeus, vetoE = etuakselin osuus vedosta,
   huippu, voima ja pito kertoimina, perapito = leveiden takarenkaiden lisäpito, raide = pyörien etäisyys keskilinjasta, keula, pera ja leveys = kori reunoihin osuessa,
   ymp = törmäysympyröiden säde ja paikka, kuva = kameran etäisyys, tunnus = ennätysten avain. Järjestystä ei saa muuttaa: nettipeli käyttää auton numeroa. */
const maasto = { tyyppi: 'maasto', pinnat: ['matto', 'sora', 'lumi', 'savi', 'nurmi'] }, tie = { tyyppi: 'rata', pinnat: ['asfaltti', 'matto'] };
const AUTOT = [
  { ...maasto, id: 'b4', tunnus: 4, nimi: 'Maastobuggy 4WD', luokka: '1:10, neliveto', kuvaus: 'Nopea ja helppo hallita', massa: 1.6, etu: .150, taka: .135, hitaus: .03, painop: .045, vetoE: .48, huippu: 1, voima: 1, pito: 1, rengas: .042, raide: .108, keula: .2, pera: .19, leveys: .115, ymp: [.125, .1], kuva: 1 },
  { ...maasto, id: 'b2', tunnus: 2, nimi: 'Maastobuggy 2WD', luokka: '1:10, takaveto', kuvaus: 'Perä irtoaa, kaasu vaatii tarkkuutta', massa: 1.6, etu: .150, taka: .135, hitaus: .03, painop: .045, vetoE: 0, huippu: 1, voima: 1, pito: 1, rengas: .042, raide: .108, keula: .2, pera: .19, leveys: .115, ymp: [.125, .1], kuva: 1 },
  { ...maasto, id: 'st', tunnus: 'st', nimi: 'Stadium truck', luokka: '1:10, takaveto', kuvaus: 'Isot pyörät, keinuu ja hyppää pehmeästi', massa: 1.9, etu: .165, taka: .14, hitaus: .042, painop: .062, vetoE: 0, huippu: .96, voima: .95, pito: 1.02, rengas: .055, raide: .13, keula: .225, pera: .205, leveys: .15, ymp: [.15, .1], kuva: 1.1, pehmea: 1.5 },
  { ...maasto, id: 'sc', tunnus: 'sc', nimi: 'Short course 4WD', luokka: '1:10, neliveto', kuvaus: 'Raskas ja leveä, kestää kolhuja', massa: 2.4, etu: .17, taka: .155, hitaus: .062, painop: .058, vetoE: .48, huippu: .95, voima: .9, pito: .98, rengas: .053, raide: .122, keula: .27, pera: .265, leveys: .148, ymp: [.148, .125], kuva: 1.18, pehmea: 1.3, kesto: .7 },
  { ...maasto, pinnat: ['sora', 'savi', 'nurmi', 'lumi'], id: 'b8', tunnus: 'b8', nimi: 'Iso buggy', luokka: '1:8, neliveto', kuvaus: 'Raskas ja voimakas, isoille radoille', massa: 3.2, etu: .168, taka: .158, hitaus: .08, painop: .055, vetoE: .45, huippu: 1.12, voima: 1.12, pito: 1.04, rengas: .056, raide: .132, keula: .245, pera: .235, leveys: .152, ymp: [.152, .11], kuva: 1.2, pehmea: 1.2, kesto: .8 },
  { ...tie, id: 'tc', tunnus: 'tc', nimi: 'Touring 4WD', luokka: '1:10, neliveto', kuvaus: 'Matala, tarkka ja nopea', massa: 1.35, etu: .13, taka: .127, hitaus: .021, painop: .026, vetoE: .5, huippu: 1.2, voima: 1.12, pito: 1.04, rengas: .032, raide: .082, keula: .215, pera: .205, leveys: .096, ymp: [.1, .11], kuva: .95 },
  { ...tie, id: 'fw', tunnus: 'fw', nimi: 'Touring etuveto', luokka: '1:10, etuveto', kuvaus: 'Puskee kaasulla, kääntyy kaasua nostamalla', massa: 1.3, etu: .108, taka: .149, hitaus: .021, painop: .03, vetoE: 1, huippu: 1.05, voima: .95, pito: 1, rengas: .032, raide: .082, keula: .19, pera: .215, leveys: .094, ymp: [.1, .105], kuva: .92 },
  { ...tie, id: 'pc', tunnus: 'pc', nimi: 'Pan car', luokka: '1:12, takaveto', kuvaus: 'Kevyt ja salamannopea kääntymään', massa: .82, etu: .11, taka: .09, hitaus: .0086, painop: .018, vetoE: 0, huippu: 1.12, voima: .95, pito: 1.02, perapito: 1.14, rengas: .024, raide: .072, keula: .185, pera: .15, leveys: .086, ymp: [.09, .085], kuva: .82 }
];
/** Auton numero nettipelin tiedoista. Vanha palvelin ja vanha asetus kertovat vain vedon. */
const autoNro = o => Number.isInteger(o?.auto) && AUTOT[o.auto] ? o.auto : o?.veto === 2 ? 1 : 0;
const sopii = (M, rata) => (rata.tyyppi ?? 'maasto') === M.tyyppi && M.pinnat.includes(rata.pinta);
/** Autolle sopivien ratojen numerot. */
const radatAutolle = nro => RADAT.map((r, i) => i).filter(i => sopii(AUTOT[nro], RADAT[i]));
const LUOKAT = [{ nimi: 'Harjoittelu', huippu: 6, voima: 6.5, palkinto: 1 }, { nimi: 'Kerho', huippu: 9, voima: 10, palkinto: 1.5 }, { nimi: 'Kilpa', huippu: 13, voima: 15, palkinto: 2.2 }];
/** Auton varustus: moottori ja pito kertoimina, isk = iskareiden laatu 0–1, vino = vääntyneen tukivarren ohjausvirhe. */
/** Säädöt −2…2. jousitus: kova sopii tasaiselle, pehmeä epätasaiselle pinnalle. */
const PERUSSAADOT = { valitys: 0, tasapaino: 0, jousitus: 0, jarrut: 0 };
const VAKIOAUTO = { teho: 1, herkkyys: 100, gyro: true, moottori: 1, pito: 1, isk: .5, servo: 1, vino: 0, eiPeruutusta: false };
class Auto {
  constructor(i = 0, sivu = 0, M = AUTOT[0]) { this.M = M; this.p = {}; this.n = {}; this.nollaa(i, sivu); }
  nollaa(i, sivu = 0) {
    i = mod(i); this.i = i; this.x = RATA[i][0] - TAN[i][1] * sivu; this.z = RATA[i][1] + TAN[i][0] * sivu; this.psi = Math.atan2(TAN[i][1], TAN[i][0]);
    this.v = this.u = this.r = 0; this.y = this.maa = KORK[i]; this.vy = 0; this.ilmassa = false;
    this.nokka = this.nokkaV = this.kall = 0; this.ax = this.ay = 0; this.kulma = 0; this.luisto = 0; this.sutii = 0; this.osuma = 0; this.osumaKohta = 0; this.isku = 0; this.pyora = 0; this.peruutus = false; this.eteni = 0;
    projisoi(this.x, this.z, i, 3, this.p); this.s = this.p.s;
  }
  askel(dt, ohj, kaasu, jarru, aset) {
    const T = LUOKAT[aset.teho], S = aset.saadot ?? PERUSSAADOT, { massa: MASSA, etu: ETU, taka: TAKA, hitaus: HITAUS, painop: PAINOP, vetoE } = this.M, AKSELI = ETU + TAKA, eturengas = vetoE > 0, takarengas = vetoE < 1, huippu = T.huippu * this.M.huippu * (1 + (aset.moottori - 1) * .7) * (1 + S.valitys * .04);
    const c = Math.cos(this.psi), s = Math.sin(this.psi), p = this.p, nop = Math.abs(this.v), pito = PINTA.pito * this.M.pito * aset.pito * (1 + S.jousitus * (PINTA.muhku ? -.008 : .008));
    // Servo: kääntyy vajaassa 0,1 sekunnissa ääriasentoon
    let tavoite = ohj * .52 * aset.herkkyys / 100 / (1 + nop * .045) + aset.vino;
    if (aset.gyro && nop > 1.5) { const rT = this.v * tavoite / (AKSELI * (1 + .012 * nop * nop)); tavoite += rajaa((rT - this.r) * .05, -.22, .22) * Math.sign(this.v); }
    tavoite = rajaa(tavoite, -.55, .55); this.kulma += rajaa(tavoite - this.kulma, -7 * aset.servo * dt, 7 * aset.servo * dt);

    // Jarru muuttuu peruutukseksi vasta, kun auto on pysähtynyt
    if (jarru < .05) this.peruutus = false; else if (this.v < .15 && kaasu < .05) this.peruutus = !aset.eiPeruutusta;
    let moottori = 0, jarrutus = 0;
    if (kaasu > .02) moottori = kaasu * MASSA * T.voima * this.M.voima * aset.moottori * (1 - S.valitys * .05) * Math.max(0, 1 - this.v / huippu);
    if (jarru > .02) { if (this.peruutus) moottori = -jarru * MASSA * 5 * Math.max(0, 1 + this.v / 2.5); else jarrutus = jarru * MASSA * 13; }
    const vierinta = MASSA * (PINTA.vierinta + (kaasu < .02 ? 1.3 : 0)) * Math.tanh(this.v * 6) + .012 * this.v * nop;

    let ax = 0, ay = 0, rp = 0; this.sutii = 0;
    if (!this.ilmassa) {
      const siirto = MASSA * this.ax * PAINOP / AKSELI;
      const Ne = Math.max(1, MASSA * G * TAKA / AKSELI - siirto), Nt = Math.max(1, MASSA * G * ETU / AKSELI + siirto);
      const jv = jarrutus * Math.tanh(this.v * 5);
      const je = .55 + S.jarrut * .06;
      // Jarru vaikuttaa vetäviin pyöriin
      let Fe = moottori * vetoE - jv * (!eturengas ? 0 : takarengas ? je : .75 + S.jarrut * .08), Ft = moottori * (1 - vetoE) - jv * (!takarengas ? 0 : eturengas ? 1 - je : .75 - S.jarrut * .08);
      const Me = pito * (.97 + S.tasapaino * .015) * Ne, Mt = pito * (this.M.perapito ?? 1) * (1 - S.tasapaino * .015) * Nt;
      this.sutii = rajaa((takarengas ? Math.abs(Ft) / Mt : Math.abs(Fe) / Me) - .9, 0, 1);
      Fe = rajaa(Fe, -Me * .92, Me * .92); Ft = rajaa(Ft, -Mt * .92, Mt * .92);
      const vv = Math.max(nop, 1), sg = this.v < -.1 ? -1 : 1;
      const ae = Math.atan2(this.u + ETU * this.r, vv) - this.kulma * sg, at = Math.atan2(this.u - TAKA * this.r, vv);
      const Se = -Math.sqrt(Me * Me - Fe * Fe) * Math.sin(C * Math.atan(PINTA.B * ae)), St = -Math.sqrt(Mt * Mt - Ft * Ft) * Math.sin(C * Math.atan(PINTA.B * at));
      // Paikallaan seisova auto ei saa kääntyä: ohjausvoima häipyy, kun vauhti loppuu
      const Seh = lerp(-MASSA * 20 * (this.u + ETU * this.r), Se, Math.min(1, nop));
      const ck = Math.cos(this.kulma), sk = Math.sin(this.kulma);
      const pit = p.kalt * (c * p.tx + s * p.tz), pois = p.kalt * (-s * p.tx + c * p.tz);
      ax = (Fe * ck - Seh * sk + Ft - vierinta) / MASSA - G * pit;
      ay = (Fe * sk + Seh * ck + St) / MASSA - G * pois;
      rp = (ETU * (Fe * sk + Seh * ck) - TAKA * St) / HITAUS - this.r * .8;
      this.luisto = nop > 1 ? rajaa((Math.max(Math.abs(ae), Math.abs(at)) - .85 / PINTA.B) * 4, 0, 1) : 0;
    } else { this.luisto = 0; ax = -.02 * this.v; }
    this.ax = lerp(this.ax, ax, .06); this.ay = lerp(this.ay, ay, .06);
    this.v += (ax + this.r * this.u) * dt; this.u += (ay - this.r * this.v) * dt; this.r += rp * dt; this.psi += this.r * dt;
    const c2 = Math.cos(this.psi), s2 = Math.sin(this.psi);
    this.x += (c2 * this.v - s2 * this.u) * dt; this.z += (s2 * this.v + c2 * this.u) * dt;
    this.pyora += (this.ilmassa ? kaasu * huippu : this.v + moottori * .03 + this.sutii * Math.sign(moottori) * 5) * dt / this.M.rengas;

    this.seinat(c2, s2); projisoi(this.x, this.z, this.i, 6, p);
    let ds = p.s - this.s; if (ds > N / 2) ds -= N; else if (ds < -N / 2) ds += N;
    this.s = p.s; this.i = p.i; this.eteni = ds * DS;

    // Pystysuunta: auto irtoaa, kun rata putoaa alta nopeammin kuin painovoima ehtii. Hyvät iskarit pitävät renkaat maassa pidempään.
    const maaV = (p.h - this.maa) / dt; this.maa = p.h; this.vy -= G * dt; this.y += this.vy * dt;
    if (this.y <= p.h) {
      if (this.ilmassa && this.vy < maaV - .8) this.isku = Math.min(1, (maaV - this.vy) / 4);
      this.y = p.h; this.vy = Math.min(maaV, 6); this.ilmassa = false;
    } else if (this.y > p.h + .008 + .012 * aset.isk * (this.M.pehmea ?? 1) - S.jousitus * .002) this.ilmassa = true;
    const rinne = Math.atan(p.kalt * (c2 * p.tx + s2 * p.tz));
    if (this.ilmassa) { this.nokkaV += (kaasu * 2.2 - jarru * 5 - this.nokkaV * .6 - this.nokka * 5) * dt; this.nokka += this.nokkaV * dt; }
    else { const e = this.nokka; this.nokka += (rinne - this.nokka) * Math.min(1, 28 * dt); this.nokkaV = lerp(this.nokkaV, rajaa((this.nokka - e) / dt, -1.5, 1.5), .1); }
    this.kall = lerp(this.kall, this.ilmassa ? 0 : -Math.atan(p.kalt * (-s2 * p.tx + c2 * p.tz)), Math.min(1, 20 * dt));
  }
  /** Törmäysimpulssi pisteessä (rx, rz) auton keskipisteestä, normaali (nx, nz) autoon päin. */
  impulssi(rx, rz, nx, nz, j) {
    const MASSA = this.M.massa, HITAUS = this.M.hitaus, c = Math.cos(this.psi), s = Math.sin(this.psi), wx = c * this.v - s * this.u + j * nx / MASSA, wz = s * this.v + c * this.u + j * nz / MASSA;
    this.r = rajaa(this.r + (rx * nz - rz * nx) * j / HITAUS, -14, 14); this.v = c * wx + s * wz; this.u = -s * wx + c * wz;
  }
  seinat(c, s) {
    const raja = PUOLI - (RATATIETO.pinta === 'lumi' ? .1 : .045);
    const { massa: MASSA, hitaus: HITAUS, keula, pera, leveys } = this.M;
    for (let q = 0; q < 4; q++) {
      const a = q < 2 ? keula : -pera, b = q % 2 ? -leveys : leveys;
      const rx = c * a - s * b, rz = s * a + c * b, n = projisoi(this.x + rx, this.z + rz, this.i, 9, this.n);
      const yli = Math.abs(n.sivu) - raja; if (yli <= 0) continue;
      const m = -Math.sign(n.sivu), nx = -n.tz * m, nz = n.tx * m; // normaali radalle päin
      this.x += nx * yli; this.z += nz * yli;
      const wx = c * this.v - s * this.u, wz = s * this.v + c * this.u, px = wx - this.r * rz, pz = wz + this.r * rx, vn = px * nx + pz * nz;
      if (vn >= 0) continue;
      const kn = rx * nz - rz * nx, j = -(RATATIETO.pinta === 'lumi' ? 1.05 : 1.25) * vn / (1 / MASSA + kn * kn / HITAUS);
      const tx = -nz, tz = nx, vt = px * tx + pz * tz, kt = rx * tz - rz * tx;
      this.impulssi(rx, rz, nx, nz, j); this.impulssi(rx, rz, tx, tz, rajaa(-vt / (1 / MASSA + kt * kt / HITAUS), -.18 * j, .18 * j));
      if (-vn > .6 && -vn / 5 > this.osuma) { this.osuma = Math.min(1.6, -vn / 5); this.osumaKohta = a > 0 ? 1 : -1; }
    }
  }
}
/** Autojen väliset törmäykset: kumpikin auto on kaksi ympyrää peräkkäin. Nettikisassa vain oma auto (ensimmäinen) törmää, ja työntö on rajattu, ettei verkon viive heitä autoa. */
function tormaykset(autot, vainOma = false) {
  const raja = vainOma ? .005 : 1;
  for (let i = 0; i < (vainOma ? 1 : autot.length); i++) for (let k = i + 1; k < autot.length; k++) {
    const A = autot[i], B = autot[k], [ra, pa] = A.M.ymp, [rb, pb] = B.M.ymp, R2 = ra + rb; if ((A.x - B.x) ** 2 + (A.z - B.z) ** 2 > (R2 + pa + pb + .05) ** 2 || Math.abs(A.y - B.y) > .12) continue;
    for (const p of [pa, -pa]) for (const q of [pb, -pb]) {
      const ax = Math.cos(A.psi) * p, az = Math.sin(A.psi) * p, bx = Math.cos(B.psi) * q, bz = Math.sin(B.psi) * q;
      let nx = A.x + ax - B.x - bx, nz = A.z + az - B.z - bz; const d = Math.hypot(nx, nz) || 1e-6; if (d >= R2) continue;
      nx /= d; nz /= d; const yli = Math.min(raja, (R2 - d) / 2); A.x += nx * yli; A.z += nz * yli; B.x -= nx * yli; B.z -= nz * yli;
      const vel = (o, rx, rz) => { const c = Math.cos(o.psi), s = Math.sin(o.psi); return [c * o.v - s * o.u - o.r * rz, s * o.v + c * o.u + o.r * rx]; };
      const a = vel(A, ax, az), b = vel(B, bx, bz), vn = (a[0] - b[0]) * nx + (a[1] - b[1]) * nz; if (vn >= 0) continue;
      const ka = ax * nz - az * nx, kb = bx * nz - bz * nx, j = -1.2 * vn / (1 / A.M.massa + 1 / B.M.massa + ka * ka / A.M.hitaus + kb * kb / B.M.hitaus);
      A.impulssi(ax, az, nx, nz, j); B.impulssi(bx, bz, -nx, -nz, j);
      const v = -vn / 6; if (v > .1) { if (v > A.osuma) { A.osuma = v; A.osumaKohta = p > 0 ? 1 : -1; } if (v > B.osuma) { B.osuma = v; B.osumaKohta = q > 0 ? 1 : -1; } }
    }
  }
}
/** Automaattikuski: ajaa keskilinjaa sivupoikkeamalla. taito säätää kaarrevauhtia. */
function automaatti(a, taito = 1, sivu = 0, pito = 1) {
  const e = Math.round((.5 + Math.abs(a.v) * .16) / DS), k0 = mod(a.i + e), q = RATA[k0], P = PINTA.pito * a.M.pito * pito;
  const virhe = kulma(Math.atan2(q[1] + TAN[k0][0] * sivu - a.z, q[0] - TAN[k0][1] * sivu - a.x) - a.psi);
  let raja = 20;
  for (let k = 0; k < 90; k += 2) raja = Math.min(raja, Math.sqrt(5.1 * P * taito / Math.max(.02, Math.abs(KAAR[mod(a.i + k)])) + 2 * 3.2 * P * k * DS));
  const d = raja - a.v;
  // Nokka sivussa radan suunnasta: kaasu kevyemmäksi, ettei auto pyörähdä
  const luisu = Math.abs(a.u) / Math.max(1, Math.abs(a.v));
  return { ohj: rajaa(virhe * 2.4, -1, 1), kaasu: rajaa(d * .6, 0, luisu > .3 ? .35 : 1), jarru: rajaa(-d * .5 - .1, 0, 1) };
}
