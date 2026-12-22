"""Tarkistaa sivujen linkit, ankkurit, otsikot ja sen, ettei mitään ladata ulkopuolelta."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

JUURI = Path(__file__).resolve().parent.parent


class Sivu(HTMLParser):
    def __init__(self):
        super().__init__()
        self.linkit, self.lataukset, self.idt, self.h1 = [], [], [], 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.idt.append(a["id"])
        if tag == "h1":
            self.h1 += 1
        if tag == "a":
            self.linkit.append(a["href"])
        if tag in ("img", "script") and a.get("src"):
            self.lataukset.append(a["src"])
        if tag == "video":
            self.lataukset += [a["src"], a["poster"]]
        if tag == "link" and a.get("rel") in ("stylesheet", "icon"):
            self.lataukset.append(a["href"])
        if tag == "img":
            assert "alt" in a, "kuvalta puuttuu alt"


sivut = {}
for p in JUURI.glob("*.html"):
    s = Sivu()
    s.feed(p.read_text(encoding="utf-8"))
    assert s.h1 == 1, f"{p.name}: h1-otsikoita {s.h1}"
    assert len(s.idt) == len(set(s.idt)), f"{p.name}: sama id kahdesti"
    sivut[p.name] = s

for nimi, s in sivut.items():
    for osoite in s.lataukset:
        assert not urlsplit(osoite).netloc, f"{nimi}: ulkoinen lataus {osoite}"
    for osoite in s.linkit + s.lataukset:
        u = urlsplit(osoite)
        if u.scheme or u.netloc:
            continue
        kohde = u.path.removeprefix("./").lstrip("/") or ("index.html" if u.path else nimi)
        assert (JUURI / kohde).is_file(), f"{nimi}: rikkinäinen linkki {osoite}"
        if u.fragment:
            assert u.fragment in sivut[kohde].idt, f"{nimi}: ankkuri puuttuu {osoite}"

assert (JUURI / "CNAME").read_text().strip() == "nordhash.fi"
print(f"OK: {len(sivut)} sivua")
