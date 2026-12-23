#!/usr/bin/env python3
"""Pobiera wyłączenia prądu (PGE) i komunikaty o wodzie i cieple (kanał RSS PGK Radomsko).
Zapisuje prad.json (kopia na wypadek awarii PGE) i woda.json. Gdy jedno źródło nie odpowie, drugie i tak się zapisze.
Kod wyjścia 1 = któreś źródło nie odpowiedziało."""
import datetime, email.utils, html, json, os, re, sys, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
KAT = os.path.dirname(os.path.abspath(__file__)); TERAZ = datetime.datetime.now(datetime.timezone.utc)
SLOWA = re.compile(r"wod[ayęoz]|wodoci|ciep[łl]|ci[śs]nieni|awari|przerw", re.I)
NIE = re.compile(r"taryf|rachunk|konkurs|przetarg|odczyt", re.I)
def pobierz(u):
    for i in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (awarie-radomsko)"}), timeout=30).read()
        except OSError:
            if i == 2: raise
def tekst(h): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h or ""))).strip()
def prad(dane):
    w = []
    for x in dane:
        a = [[t["communeName"], t["cityName"], t.get("streetName") or "", y.get("numbers") or ""] for y in x.get("addresses") or [] for t in [y.get("teryt") or {}] if t.get("countyCode") == "1012"]
        if a and not x.get("revoked"): w.append({"i": x["id"], "t": x["type"], "s": x["startAt"], "e": x["stopAt"], "a": a})
    return w
def woda(rss, stare):
    w = {x["l"]: x for x in stare}
    for i in ET.fromstring(rss).iter("item"):
        t, o, l = tekst(i.findtext("title")), tekst(i.findtext("description")), (i.findtext("link") or "").strip()
        if not l.startswith("http") or not SLOWA.search(t) or NIE.search(t): continue
        d = email.utils.parsedate_to_datetime(i.findtext("pubDate")).date().isoformat()
        w[l] = {"d": d, "t": t, "o": o[:600] + ("…" if len(o) > 600 else ""), "l": l}
    gr = (TERAZ - datetime.timedelta(days=30)).date().isoformat()
    return sorted((x for x in w.values() if x["d"] >= gr), key=lambda x: x["d"], reverse=True)
def zapisz(n, d): open(os.path.join(KAT, n), "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False) + "\n")
def wczytaj(n):
    try: return json.load(open(os.path.join(KAT, n), encoding="utf-8"))
    except (OSError, ValueError): return {}
if __name__ == "__main__":
    zle = 0; pl = TERAZ.astimezone(__import__("zoneinfo").ZoneInfo("Europe/Warsaw"))
    try:
        q = urllib.parse.urlencode([("startAtTo", (pl + datetime.timedelta(days=45)).strftime("%Y-%m-%d 23:59:59")), ("stopAtFrom", pl.strftime("%Y-%m-%d %H:%M:00")), ("types[]", 1), ("types[]", 2)])
        l = prad(json.loads(pobierz("https://power-outage.gkpge.pl/api/power-outage?" + q))); zapisz("prad.json", {"kiedy": pl.strftime("%Y-%m-%d %H:%M"), "l": l}); print("Prąd:", len(l), "wpisów")
    except Exception as x: zle = 1; print("Prąd: nie udało się:", repr(x))
    try:
        l = woda(pobierz("https://www.pgk-radomsko.pl/?format=feed&type=rss"), wczytaj("woda.json").get("wpisy", [])); zapisz("woda.json", {"kiedy": TERAZ.strftime("%Y-%m-%dT%H:%M:00Z"), "wpisy": l}); print("Woda:", len(l), "komunikatów")
    except Exception as x: zle = 1; print("Woda: nie udało się:", repr(x))
    sys.exit(zle)
