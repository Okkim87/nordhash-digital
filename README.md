# Pikkurata – esittelysivusto

Staattinen sivusto osoitteessa https://nordhash.fi/ (GitHub Pages, `main`-haaran juuri). Kun muutos viedään `main`-haaraan, se julkaistaan.

- `index.html`: etusivu, Pikkurata-peli
- `rc-auton-ajo-netissa.html`: vanha osoite, ohjaa etusivulle
- `kayttoehdot.html`, `tietosuoja.html`, `404.html`
- `style.css`, `script.js`, `fonts/`, `favicon.svg`, `jakokuva.png`
- `CNAME`: pitää nordhash.fi-osoitteen käytössä, älä poista

`analytiikka.js`: Google Analytics 4 (`G-F93778VN28`). Googlen skripti ladataan vasta kävijän luvalla. Muuta ei ladata ulkopuolelta. Jos analytiikka muuttuu, päivitä myös `tietosuoja.html`.

## Kun peli avataan

Kirjoita pelin osoite `script.js`:n alkuun kohtaan `PELI`. Silloin etusivun "Avataan pian" -tekstit vaihtuvat pelin linkeiksi. Pelin kuvat ovat kansiossa `kuvat/` (`peli-*.jpg`), ja ne on otettu pelistä.

**Repo on julkinen.** Älä lisää tänne API-avaimia, palvelimen asetuksia tai asiakastietoja.

## Tarkistus

```bash
python3 tests/tarkista.py
python3 -m http.server 4173   # esikatselu: http://localhost:4173
```
