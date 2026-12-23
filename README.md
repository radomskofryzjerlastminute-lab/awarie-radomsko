# Brak prądu lub wody – Radomsko i powiat
Adres: https://awarie.radomskolastminute.pl (GitHub Pages, `CNAME` – nie usuwać).
- Prąd: aplikacja przy otwarciu czyta wykaz PGE (`power-outage.gkpge.pl`, powiat 1012). Godziny są polskie, nie dodawać godziny. `prad.json` to kopia na wypadek awarii PGE.
- Woda i ciepło: `pobierz.py` co godzinę czyta kanał RSS PGK Radomsko i zapisuje `woda.json`. Tylko miasto Radomsko.
- `ulice.json`: podpowiedzi ulic (© autorzy OpenStreetMap).
- Po zmianie `index.html`, `app.js`, `style.css` podnieść `?v=` w `index.html` i `sw.js` oraz `CACHE` w `sw.js`.
- Test: `?teraz=2027-01-04T09:00`.
