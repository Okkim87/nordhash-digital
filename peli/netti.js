'use strict';
/* Moninpeli ja livekatselu. Jokainen selain laskee oman autonsa ja lähettää sen paikan palvelimelle 15 kertaa sekunnissa.
   Palvelimen osoite on index.html:n meta-tiedossa "pikkurata-palvelin" (tyhjä = nettipeli ei ole vielä auki). */
const netti = (() => {
  const osoite = (document.querySelector('meta[name=pikkurata-palvelin]')?.content || '').replace(/\/$/, ''), VIIVE = .13;
  let ws = null, mina = null, huone = null, rooli = null, lahetys = 0, suljettu = false;
  const etat = new Map(), siisti = t => String(t ?? '').slice(0, 16), otsikko = t => String(t ?? '').slice(0, 40);
  const tilateksti = t => { $('nTila').textContent = t; };
  const laheta = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const etaAuto = () => ({ x: 0, y: 0, z: 0, psi: 0, nokka: 0, kall: 0, v: 0, u: 0, r: 0, kulma: 0, luisto: 0, sutii: 0, ilmassa: false, isku: 0, ax: 0, ay: 0, pyora: 0, osuma: 0, s: 0, eteni: 0, p: { sivu: 0 }, impulssi: Auto.prototype.impulssi, M: auto.M });
  const kelloNyt = () => (performance.now() - kisa.hetki) / 1000;
  function ota(id, a) { // [x, y, z, psi, nokka, v, kulma, luisto, ilmassa, matka, kisakello, sivunopeus, kääntymisnopeus]
    const e = etat.get(id); if (!e || !Array.isArray(a) || a.length < 10 || !a.every(Number.isFinite)) return; if (muoto === 'netti') ennuste(e, a); e.jono.push({ t: performance.now() / 1000, a }); if (e.jono.length > 12) e.jono.shift();
  }
  /** Kisakello palvelimen ajasta. Nopeimmin tullut viesti on tarkin, joten kello korjautuu vain siihen suuntaan. */
  const tahdista = (aika, tullut) => { if (kisa?.netti && Number.isFinite(aika)) kisa.hetki = Math.min(kisa.hetki, tullut - aika * 1000); };
  function kisaan(l) {
    const tullut = performance.now(); // radan rakentaminen kestää, joten aika otetaan talteen heti
    poistaKisa(); vaihdaAuto(autoNro(l), l.rata); etat.clear();
    muoto = rooli === 'katsoja' ? 'katso' : 'netti'; aset = { ...VAKIOAUTO, teho: l.teho, herkkyys: asetus.herkkyys, gyro: false, eiPeruutusta: true }; asetus.teho = l.teho; nollaaKierrokset();
    const autot = l.jarjestys.map((q, k) => {
      if (q.id === mina && rooli === 'ajaja') { minaOsa.vilppi = false; ruutuun(minaOsa, k); return minaOsa; }
      const o = { nimi: siisti(q.nimi), vari: q.vari, malli: teeVastustaja(q.vari, siisti(q.numero).slice(0, 2)), auto: new Auto(0, 0, auto.M), eta: true, id: q.id, jono: [] }; ruutuun(o, k); const a = Object.assign(etaAuto(), { x: o.auto.x, y: o.auto.y, z: o.auto.z, psi: o.auto.psi }); o.auto = a; etat.set(q.id, o); return o;
    });
    kisa = { aika: l.aika, kesto: l.kesto, valo: 0, autot, netti: true, hetki: tullut - l.aika * 1000 }; minaOsa.maalissa = false; $('bNosta').textContent = rooli === 'katsoja' ? 'Seuraava' : 'Nosta'; $('bTauko').textContent = 'Poistu'; aloitaAjo(); if (rooli === 'katsoja') viesti('Katsot kisaa livenä');
  }
  /* Kisassa muut autot näytetään siellä, missä ne ovat juuri nyt: viimeinen tieto on verkon viiveen verran vanha, joten autoa ajetaan eteenpäin
     sen omalla nopeudella ja kääntymisellä. Ilman tätä rinnakkain ajavat autot näkisivät toisensa eri kohdassa eivätkä osuisi toisiinsa. */
  const IKA = .4, tyhja = () => ({ x: 0, z: 0, psi: 0, vx: 0, vz: 0, r: 0 });
  function arvioi(n, t) { // paikka hetkellä t: kaari, jonka nopeus ja kääntyminen pysyvät samoina
    const h = rajaa(t - n.t, 0, IKA), k = n.psi + n.r * h / 2, c = Math.cos(k), s = Math.sin(k);
    return { x: n.x + (c * n.v - s * n.u) * h, z: n.z + (s * n.v + c * n.u) * h, psi: n.psi + n.r * h, h };
  }
  function ennuste(o, a) {
    const n = { x: a[0], y: a[1], z: a[2], psi: a[3], nokka: a[4], v: a[5], kulma: a[6], luisto: a[7], ilmassa: !!a[8], matka: a[9], t: a[10] ?? kelloNyt() - .1, u: a[11] ?? 0, r: rajaa(a[12] ?? 0, -8, 8) }, t = o.nyt ?? kelloNyt();
    if (o.n) { // uusi tieto ei saa hypäyttää autoa: ero vanhaan arvioon jää poikkeamaksi, joka häviää vähitellen
      if (n.t <= o.n.t) return; const p = arvioi(o.n, t), q = arvioi(n, t), e = o.ero; e.x += p.x - q.x; e.z += p.z - q.z; e.psi += kulma(p.psi - q.psi);
      if (Math.hypot(e.x, e.z) > 1.2) o.ero = tyhja();
    } else o.ero = tyhja();
    o.n = n;
  }
  /** Muun kuskin auto yhden fysiikka-askeleen eteenpäin. */
  function askel(o, dt) {
    const n = o.n; if (!n) return; o.nyt += dt; const A = o.auto, e = o.ero, h = Math.exp(-dt * 7), hv = Math.exp(-dt * 5);
    e.x = (e.x + e.vx * dt) * h; e.z = (e.z + e.vz * dt) * h; e.psi = (e.psi + e.r * dt) * h; e.vx *= hv; e.vz *= hv; e.r *= hv;
    const p = arvioi(n, o.nyt), liikkuu = o.nyt - n.t < IKA; A.x = p.x + e.x; A.z = p.z + e.z; A.psi = p.psi + e.psi;
    const c = Math.cos(A.psi), s = Math.sin(A.psi), v = liikkuu ? n.v : 0; A.v = v + c * e.vx + s * e.vz; A.u = (liikkuu ? n.u : 0) - s * e.vx + c * e.vz; A.r = (liikkuu ? n.r : 0) + e.r; A.pyora += v * dt / A.M.rengas;
    if (!o.maalissa) { o.matka = n.matka + n.v * p.h; o.taydet = Math.floor(o.matka / PITUUS); }
  }
  /** Oma auto törmää muihin. Muiden autojen saama isku näkyy heti poikkeamana, ja todellinen liike tulee perässä verkosta. */
  function tormaa() {
    if (nostoT > 0) minaOsa.vapaa = true; if (kisa.aika < 0 || minaOsa.maalissa) return;
    const lahella = [...etat.values()].filter(o => o.n && !o.maalissa && o.nyt - o.n.t < 1 && (o.auto.x - auto.x) ** 2 + (o.auto.z - auto.z) ** 2 < .36);
    if (minaOsa.vapaa) { minaOsa.vapaa = nostoT > 0 || lahella.length > 0; return; } // radalle nostettu auto ei synny toisen päälle
    if (!lahella.length) return; const maailma = A => { const c = Math.cos(A.psi), s = Math.sin(A.psi); return [A.x, A.z, c * A.v - s * A.u, s * A.v + c * A.u, A.r]; }, ennen = lahella.map(o => maailma(o.auto));
    tormaykset([auto, ...lahella.map(o => o.auto)], true);
    lahella.forEach((o, i) => { const a = ennen[i], b = maailma(o.auto), e = o.ero; e.x += b[0] - a[0]; e.z += b[1] - a[1]; e.vx += b[2] - a[2]; e.vz += b[3] - a[3]; e.r += b[4] - a[4]; });
  }
  function viestiTuli(d) {
    if (d.t === 'tilat') { tahdista(d.k, performance.now()); for (const [id, a] of d.l) if (id !== mina) ota(id, a); return; }
    if (d.t === 'huone') { mina = d.mina ?? mina; huone = d; if (d.vaihe === 'ajo' && d.lahto) { if (!kisa) kisaan(d.lahto); else tahdista(d.lahto.aika, performance.now()); } piirra(); }
    if (d.t === 'lahto') kisaan(d.lahto);
    if (d.t === 'maali') { const o = etat.get(d.id); if (o) { o.maalissa = true; o.tulosAika = d.aika; o.taydet = d.kierrokset; } }
    if (d.t === 'tulos') { const l = d.l.map(o => ({ nimi: siisti(o.nimi), mina: o.id === mina, kierrokset: o.kierrokset, aika: o.aika, paras: o.paras })), i = l.findIndex(o => o.mina); naytaTulos(l, i < 0 ? 'Kisan tulokset' : `${i + 1}. sija`, 'Uusi kisa alkaa huoneesta.'); lopeta('tulos'); }
    if (d.t === 'virhe') { tilateksti(String(d.syy).slice(0, 120)); }
  }
  function lopeta(lehti) { $('bNosta').textContent = 'Nosta'; $('bTauko').textContent = 'Tauko'; etat.clear(); valikkoon(lehti); vaihdaAuto(asetus.auto > 1 ? 0 : asetus.auto, KERHO); naytaAsetukset(); demo.nayta(); piirra(); if (demo.loppu() && huone && rooli === 'ajaja') poistu(); }
  function avaa(koodi, r) {
    if (!osoite || r === 'ajaja' && demo.loppu()) return; poistu(true); rooli = r; suljettu = false; tilateksti('Yhdistetään…'); const nimi = siisti($('nNimi').value.trim()) || 'Kuski'; muisti.kirjoita('nimi', nimi);
    const s = ws = new WebSocket(`${osoite.replace(/^http/, 'ws')}/huone/${encodeURIComponent(koodi)}?rooli=${r}&nimi=${encodeURIComponent(nimi)}`);
    s.onopen = () => tilateksti(''); s.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch { return; } viestiTuli(d); };
    s.onclose = e => { if (ws !== s) return; ws = null; huone = null; if (!suljettu) tilateksti(e.reason || 'Yhteys katkesi.'); if (kisa?.netti) lopeta('netti'); piirra(); };
  }
  function poistu(hiljaa) { suljettu = true; const s = ws; ws = null; huone = null; s?.close(); if (kisa?.netti) lopeta('netti'); if (!hiljaa) { piirra(); lista(); } }
  async function luo() {
    try { const v = await fetch(osoite + '/huoneet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nimi: otsikko($('nOma').value), julkinen: $('nJulkinen').checked, rata: asetus.rata, auto: asetus.auto, teho: asetus.teho, kesto: asetus.kesto }) }); if (!v.ok) throw 0; avaa((await v.json()).koodi, 'ajaja'); } catch { tilateksti('Huonetta ei saatu luotua. Yritä hetken päästä uudelleen.'); }
  }
  async function lista() {
    $('nEi').hidden = !!osoite; $('nAuki').hidden = !osoite; if (!osoite || huone) return;
    try {
      const l = await (await fetch(osoite + '/huoneet')).json(); $('nLista').replaceChildren(...l.slice(0, 20).map(h => el('div', { class: 'huone' }, el('div', {}, el('b', {}, otsikko(h.nimi) || (RADAT[h.rata]?.nimi ?? 'Rata')), el('span', { class: 'ala' }, `${h.nimi ? (RADAT[h.rata]?.nimi ?? 'Rata') + ', ' : ''}${AUTOT[autoNro(h)].nimi}, ${h.ajajia} / 8 kuskia, ${h.katsojia} ${h.katsojia === 1 ? 'katsoja' : 'katsojaa'}${h.vaihe === 'ajo' ? ', kisa käynnissä' : ''}`)),
        el('button', { type: 'button', class: 'sivu pieni', disabled: h.ajajia >= 8 || h.vaihe === 'ajo', onclick: () => avaa(h.koodi, 'ajaja') }, 'Aja'), el('button', { type: 'button', class: 'sivu pieni', onclick: () => avaa(h.koodi, 'katsoja') }, 'Katso'))));
      if (!l.length) $('nLista').textContent = 'Ei avoimia huoneita juuri nyt. Luo oma ja kutsu kaverit.';
    } catch { $('nLista').textContent = 'Huonelistaa ei saatu haettua.'; }
  }
  function piirra() {
    $('nAula').hidden = !!huone; $('nHuone').hidden = !huone; if (!huone) return; const johtaja = huone.johtaja === mina;
    $('nOtsikko').textContent = otsikko(huone.nimi); $('nOtsikko').hidden = !huone.nimi; $('nKoodi').textContent = huone.koodi; $('nPelaajat').replaceChildren(...huone.pelaajat.map(p => el('li', {}, el('i', { style: `background:${/^#[0-9a-f]{6}$/i.test(p.vari) ? p.vari : '#888'}` }), siisti(p.nimi) + (p.id === mina ? ' (sinä)' : '') + (p.id === huone.johtaja ? ', kisajohtaja' : ''))));
    $('nKatsojia').textContent = huone.katsojia ? `${huone.katsojia} ${huone.katsojia === 1 ? 'katsoja' : 'katsojaa'}` : ''; const a = huone.asetukset; $('nAsetukset').textContent = `${RADAT[a.rata]?.nimi}, ${AUTOT[autoNro(a)].nimi}, ${LUOKAT[a.teho]?.nimi}, ${a.kesto / 60} min`;
    $('nAloita').hidden = !johtaja || huone.vaihe === 'ajo'; $('nJohtaja').hidden = !johtaja; $('nOdota').hidden = johtaja; $('nOdota').textContent = huone.vaihe === 'ajo' ? 'Kisa on käynnissä.' : 'Odotetaan, että kisajohtaja aloittaa.';
  }
  function asetukset() { if (huone && huone.johtaja === mina && huone.vaihe !== 'ajo') laheta({ t: 'asetukset', rata: asetus.rata, auto: asetus.auto, teho: asetus.teho, kesto: asetus.kesto }); }
  function paivita(dt) {
    if (!kisa?.netti) return; const nyt = performance.now() / 1000 - VIIVE;
    const kello = (performance.now() - kisa.hetki) / 1000; if (Math.abs(kello - kisa.aika) > .4) kisa.aika = kello; // taustalla ollut välilehti tai hidas laite jää muuten jälkeen palvelimen kellosta
    if (muoto === 'netti') for (const o of etat.values()) { // kisassa paikka tulee ennusteesta (askel), täällä vain korkeus ja asento
      o.nyt = kello - dt; if (!o.n) continue; const n = o.n, A = o.auto, p = projisoi(A.x, A.z, mod(Math.round(o.matka / DS)), 12, o.pp ??= {}); A.ilmassa = n.ilmassa; A.y = n.ilmassa ? Math.max(n.y, p.h) : p.h; A.nokka = n.nokka; A.kulma = n.kulma; A.luisto = n.luisto;
    } else for (const o of etat.values()) { // katsojalle tasainen liike kahden viimeisen näytteen väliltä
      const j = o.jono; if (!j.length) continue; let i = j.length - 1; while (i > 0 && j[i].t > nyt) i--; const p = j[i], q = j[Math.min(i + 1, j.length - 1)], f = q === p ? 0 : rajaa((nyt - p.t) / Math.max(.001, q.t - p.t), 0, 1), A = o.auto, s = k => lerp(p.a[k], q.a[k], f);
      A.x = s(0); A.y = s(1); A.z = s(2); A.psi = p.a[3] + kulma(q.a[3] - p.a[3]) * f; A.nokka = s(4); A.v = s(5); A.kulma = s(6); A.luisto = s(7); A.ilmassa = !!p.a[8]; A.pyora += A.v * dt / A.M.rengas; if (!o.maalissa) { o.matka = s(9); o.taydet = Math.floor(o.matka / PITUUS); }
    }
    if (muoto === 'netti' && (lahetys += dt) > 1 / 15) { lahetys = 0; const a = auto; laheta({ t: 'tila', a: [a.x, a.y, a.z, kulma(a.psi), a.nokka, a.v, a.kulma, a.luisto, a.ilmassa ? 1 : 0, minaOsa.matka, kello - dt, a.u, a.r].map(v => Math.round(v * 1000) / 1000) }); }
  }
  function kaynnista() {
    $('nNimi').value = muisti.lue('nimi', ''); $('nLuo').addEventListener('click', luo); $('nPaivita').addEventListener('click', lista); $('nPoistu').addEventListener('click', () => poistu());
    const koodi = () => $('nKoodiIn').value.trim().toUpperCase(); $('nLiity').addEventListener('click', () => koodi() && avaa(koodi(), 'ajaja')); $('nKatso').addEventListener('click', () => koodi() && avaa(koodi(), 'katsoja'));
    $('nAloita').addEventListener('click', () => { aloitaAani(); laheta({ t: 'aloita' }); });
    const kopioi = async (sivu, merkki, teksti) => { const l = new URL((/\/(koko|peli)\/$/.test(location.pathname) ? sivu : location.pathname) + merkki + huone.koodi, location.href).href; try { await navigator.clipboard.writeText(l); viesti(teksti); } catch { tilateksti(l); } };
    $('nJaa').addEventListener('click', () => kopioi('../katso/', '#katso-', 'Katselulinkki kopioitu'));
    $('nKutsu').addEventListener('click', () => kopioi('../peli/', '#aja-', 'Kutsulinkki kopioitu')); // demossa pääsee kisaan ilman avauskoodia
    const m = /^#(aja|katso)-([A-Z0-9]{5})$/i.exec(location.hash); if (m && osoite) { avaaLehti('netti'); if (m[1].toLowerCase() === 'aja') tilateksti('Kirjoita nimesi ja paina Aja mukana.'); $('nKoodiIn').value = m[2].toUpperCase(); if (m[1] === 'katso') avaa(m[2].toUpperCase(), 'katsoja'); }
  }
  return { paivita, askel, tormaa, laheta, lista, asetukset, poistu, avaa, kaynnista, get huone() { return huone; } };
})();
