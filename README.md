# Pikkurata – esittelysivusto

Staattinen sivusto osoitteessa https://nordhash.fi/ (GitHub Pages, `main`-haaran juuri). Kun muutos viedään `main`-haaraan, se julkaistaan.

- `index.html`: etusivu
- `rc-auton-ajo-netissa.html`: opas hakukoneista tuleville
- `kayttoehdot.html`, `tietosuoja.html`, `404.html`
- `style.css`, `script.js`, `fonts/`, `favicon.svg`, `jakokuva.png`
- `video/`: etusivun esittelyvideo. Siinä lukee "Avataan pian", joten sen osio piilotetaan, kun rata avataan
- `CNAME`: pitää nordhash.fi-osoitteen käytössä, älä poista

`analytiikka.js`: Google Analytics 4 (`G-F93778VN28`). Googlen skripti ladataan vasta kävijän luvalla. Muuta ei ladata ulkopuolelta. Jos analytiikka muuttuu, päivitä myös `tietosuoja.html`.

## Kun rata avataan

Ajopalvelin ei toimi GitHub Pagesissa, vaan se pyörii muualla. Kirjoita sen julkinen osoite `script.js`:n alkuun kohtaan `PALVELU`. Silloin "Avataan pian" -tekstit vaihtuvat ajamisen ja ostamisen linkeiksi.

Hinnat, aukioloajat ja säännöt ovat myös palvelimen koodissa. Pidä ne samoina.

**Repo on julkinen.** Älä lisää tänne API-avaimia, palvelimen asetuksia tai asiakastietoja.

## Tarkistus

```bash
python3 tests/tarkista.py
python3 -m http.server 4173   # esikatselu: http://localhost:4173
```
