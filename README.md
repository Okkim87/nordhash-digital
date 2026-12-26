# Pikkurata – esittelysivusto

Staattinen sivusto osoitteessa https://nordhash.fi/ (GitHub Pages, `main`-haaran juuri). Kun muutos viedään `main`-haaraan, se julkaistaan.

- `index.html`: etusivu, Pikkurata-peli
- `rc-auton-ajo-netissa.html`: vanha osoite, ohjaa etusivulle
- `kayttoehdot.html`, `tietosuoja.html`, `404.html`
- `style.css`, `fonts/`, `favicon.svg`, `jakokuva.png`
- `peli/`: ilmainen 15 minuutin demo
- `katso/`: ilmainen kisojen livekatselu
- `koko/`: koko peli salattuna, `koko/osta.html` on ostosivu. Maksut (SumUp) hoitaa pelipalvelin, jonka koodi ei ole tässä repossa. Ostosivulle ei ole vielä linkkiä, koska myynti ei ole alkanut.
- `CNAME`: pitää nordhash.fi-osoitteen käytössä, älä poista

`analytiikka.js`: Google Analytics 4 (`G-F93778VN28`). Googlen skripti ladataan vasta kävijän luvalla. Muuta ei ladata ulkopuolelta. Jos analytiikka muuttuu, päivitä myös `tietosuoja.html`.

## Demo

`peli/` on ilmainen demo: 15 minuuttia ajoa Kerhohallissa ja nettikisoissa. Se on tehty pelin lähdekoodista skriptillä, joka jättää vastustajat, sarjan, varikon ja valmentajan pois. `peli/palaute.js` on myös etusivun palautelaatikko. Älä muokkaa sitä käsin. Koko pelin koodi ei kuulu tähän julkiseen repoon. Pelin kuvat ovat kansiossa `kuvat/` (`peli-*.jpg`).

Pelin moottorin ääni: Wu Tsan-Cheng, "Remote control car", radio aporee, public domain.

**Repo on julkinen.** Älä lisää tänne API-avaimia, palvelimen asetuksia tai asiakastietoja.

## Tarkistus

```bash
python3 tests/tarkista.py
python3 -m http.server 4173   # esikatselu: http://localhost:4173
```
