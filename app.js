"use strict";
var $ = function (i) { return document.getElementById(i); }, P = null, W = null, U = {}, STAN = "", GM = "";
var API = "https://power-outage.gkpge.pl/api/power-outage?";
var DNI = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
function e(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function dw(n) { return (n < 10 ? "0" : "") + n; }
function teraz() { // czas polski jako tekst RRRR-MM-DD GG:MM
  var q = new URLSearchParams(location.search).get("teraz"); if (q && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(q)) return q.replace("T", " ");
  var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
  return p.year + "-" + p.month + "-" + p.day + " " + p.hour + ":" + p.minute;
}
function plus(d, n) { var x = new Date(d.slice(0, 10) + "T00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function dzien(d) { var t = teraz(), x = new Date(d.slice(0, 10) + "T00:00Z"), s = x.getUTCDate() + "." + dw(x.getUTCMonth() + 1); return (d.slice(0, 10) === t.slice(0, 10) ? "dziś, " : d.slice(0, 10) === plus(t, 1) ? "jutro, " : "") + DNI[x.getUTCDay()] + " " + s; }
function g(d) { return d.slice(11, 16).replace(/^0/, ""); }
function kiedy(x) { return x.s.slice(0, 10) === x.e.slice(0, 10) ? dzien(x.s) + ", " + g(x.s) + "–" + g(x.e) : "od " + dzien(x.s) + " " + g(x.s) + " do " + dzien(x.e) + " " + g(x.e); }

/* ---- porównywanie adresów ---- */
function norm(s) { return String(s || "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(ul|al|aleja|aleje|pl|plac|os|osiedle|ks|ksiedza|gen|generala|sw|swietego|swietej|dr|prof)\b\.?/g, " ").replace(/[^a-z0-9]+/g, " ").trim(); }
function taSama(a, b) { a = norm(a).split(" "); b = norm(b).split(" "); if (!a[0] || !b[0]) return false; var k = a.length < b.length ? a : b, d = k === a ? b : a; return k.every(function (x, i) { var y = d[d.length - k.length + i]; return x === y || (i < k.length - 1 && (x[0] === y[0] && (x.length === 1 || y.length === 1))); }); }
/* tak / nie / dz (tylko działki albo opis bez numerów) */
function numer(lista, nr) {
  var n = parseInt(nr, 10); if (!lista || !n) return "dz";
  var s = lista.toLowerCase().replace(/dz\.?\s*[\d\/]+/g, " ").replace(/[,;]/g, " ").trim(); if (!/\d/.test(s)) return "dz";
  var t = s.split(/\s+/), czysty = String(nr).toLowerCase().replace(/\s/g, ""), litera = /[a-z]/.test(czysty);
  for (var i = 0; i < t.length; i++) {
    var r = t[i].match(/^(\d+)[a-z]?(?:\/\d+)?-(\d+)[a-z]?(?:\/\d+)?$/);
    if (r) { var par = /^parz/.test(t[i + 1] || "") ? 0 : /^nieparz/.test(t[i + 1] || "") ? 1 : -1; if (n >= +r[1] && n <= +r[2] && (par < 0 || n % 2 === par)) return "tak"; }
    else if (t[i] === czysty || (parseInt(t[i], 10) === n && (!litera || /^\d+$/.test(t[i])))) return "tak";
  }
  return "nie";
}
function dopasuj(x, m, u, nr) {
  var w = ""; x.a.forEach(function (a) { // [gmina, miejscowość, ulica, numery]
    if (norm(a[1]) !== norm(m)) return; if (a[2] && u && !taSama(a[2], u)) return;
    var r = (a[2] && !u) || !nr ? "ulica" : numer(a[3], nr); if (r === "tak" || (r !== "nie" && w !== "tak") || !w) w = r;
  }); return w;
}

/* ---- ekrany ---- */
function wazne(l) { var t = teraz(); return l.filter(function (x) { return x.e.slice(0, 16) > t; }).sort(function (a, b) { return a.s < b.s ? -1 : a.s > b.s ? 1 : 0; }); }
function scal(l) { var o = {}, w = []; l.forEach(function (x) { var k = x.t + x.s + x.e + x.a.map(function (a) { return a[1] + a[2]; }).sort().join(); if (o[k]) x.a.forEach(function (a) { o[k].a.forEach(function (b) { if (a[1] === b[1] && a[2] === b[2] && a[3] !== b[3]) b[3] = b[3].length >= a[3].length && numeryW(a[3], b[3]) ? b[3] : numeryW(b[3], a[3]) ? a[3] : b[3] + " " + a[3]; }); }); else { o[k] = { i: x.i, t: x.t, s: x.s, e: x.e, a: x.a.map(function (a) { return a.slice(); }) }; w.push(o[k]); } }); return w; }
function numeryW(a, b) { // czy wszystkie numery z a są w b
  return /^[\d\sa-z-]+$/i.test(a) && !/parz/.test(a) && a.split(/\s+/).every(function (n) { var r = n.match(/^(\d+)-(\d+)$/); if (!r) return n.indexOf("-") < 0 && numer(b, n) === "tak"; for (var i = +r[1]; i <= +r[2]; i++) if (numer(b, String(i)) !== "tak") return false; return true; });
}
var MC = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"], DK = ["niedz.", "pon.", "wt.", "śr.", "czw.", "pt.", "sob."];
var RY = { prad: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#0f2038"/><path d="M36 9 16 36h13l-3 19 22-29H34Z" fill="#ffd02e"/></svg>', woda: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#fff"/><path d="M32 10s16 17 16 28a16 16 0 0 1-32 0c0-11 16-28 16-28Z" fill="#1173c7"/><path d="M24 38c0 5 3 8 7 9" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none"/></svg>', ok: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#127a45"/><path d="m18 33 10 10 19-21" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>' };
function kal(d) { var x = new Date(d.slice(0, 10) + "T00:00Z"); return '<div class="kal" aria-hidden="true"><i>' + MC[x.getUTCMonth()] + "</i><b>" + x.getUTCDate() + "</b></div>"; }
function doba(x) { if (x.s.slice(0, 10) !== x.e.slice(0, 10)) return ""; function m(d) { return (+d.slice(11, 13) * 60 + +d.slice(14, 16)) / 14.4; } return '<div class="sz" aria-hidden="true"><div class="pas"><i style="left:' + m(x.s).toFixed(1) + "%;width:" + (m(x.e) - m(x.s)).toFixed(1) + '%"></i></div><div class="gz"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>'; }
function miejsca(l) { return '<ul class="adr">' + l.map(function (a) { return "<li><b>" + e(a[1] + (a[2] ? ", " + a[2] : "")) + "</b>" + (a[3] ? "<span>nr " + e(a[3]) + "</span>" : "") + "</li>"; }).join("") + "</ul>"; }
function wpis(x, znak) {
  var jeden = x.s.slice(0, 10) === x.e.slice(0, 10), z = znak || (x.s.slice(0, 16) <= teraz() ? "Trwa" : "");
  return "<li>" + kal(x.s) + "<div>" + (z ? '<span class="st' + (z === "Twój adres" || z === "Trwa" ? "" : " obok") + '">' + z + "</span>" : "") + "<h3>" + (x.t === 1 ? "Awaria prądu" : "Wyłączenie prądu") + "</h3>" + (jeden ? '<p class="dz">' + e(dzien(x.s)) + '</p><p class="godz">' + g(x.s) + "–" + g(x.e) + "</p>" : '<p class="dz">' + e(kiedy(x)) + "</p>") + "</div>" + doba(x) +
    (x.a.length > 4 ? miejsca(x.a.slice(0, 3)) + '<details class="ow"><summary>Pokaż pozostałe miejsca (' + (x.a.length - 3) + ")</summary>" + miejsca(x.a.slice(3)) + "</details>" : miejsca(x.a)) + '<div class="bil"><button type="button" class="kup dr" data-ics="' + x.i + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M12 13v5M9.500 15.500h5"/></svg>Przypomnij</button></div></li>';
}
function swieze() { return STAN === "zywe" ? '<p class="cicho">Dane PGE pobrane przed chwilą.</p>' : STAN === "kopia" ? '<p class="uw">Nie udało się połączyć z PGE. To zapisana lista z ' + e(P.kiedy.replace(/^(\d+)-(\d+)-(\d+) /, "$3.$2.$1, ")) + ".</p>" : ""; }
function wody() { var t = plus(teraz(), -14); return (W && W.wpisy || []).filter(function (x) { return x.d >= t; }); }
function wodaWpis(x) { return '<li class="woda">' + kal(x.d) + "<div><h3>" + e(x.t) + '</h3><p class="cicho">Ogłoszono ' + e(x.d.split("-").reverse().join(".")) + "</p></div>" + (x.o ? '<p class="ow">' + e(x.o) + "</p>" : "") + '<div class="bil"><a class="kup dr" target="_blank" rel="noopener" href="' + e(x.l) + '">Cały komunikat</a></div></li>'; }
function wodaStan() { var h = W ? (Date.now() - Date.parse(W.kiedy)) / 36e5 : 999; return h > 12 ? '<p class="uw">Komunikaty o wodzie nie były ostatnio odświeżane. Najpewniej zadzwoń albo zajrzyj na stronę PGK.</p>' : ""; }
function tel(n, op) { return '<a class="kup" href="tel:' + (n.length === 9 ? "+48" : "") + n + '">' + op + "</a>"; }
var TEL = '<h2>Nie ma teraz?</h2><div class="trio"><a href="tel:991"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4a14 14 0 0 1 8 25.500c-1.500 1.100-2 2.500-2 4.500H18c0-2-.5-3.400-2-4.500A14 14 0 0 1 24 4z" fill="#ffd23f"/><path d="M18 36h12v3a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z" fill="#5d6d7e"/><path d="M26 9l-8 12h5l-1 8 8-12h-5z" fill="#26313d"/></svg><b>Prądu</b><span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h3l2 5-2.500 1.700a12 12 0 0 0 5.800 5.800L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>991</span></a><a href="tel:+48446824644"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 9h15a9 9 0 0 1 9 9v3h-8v-2a2 2 0 0 0-2-2H6z" fill="#8a9aab"/><path d="M4 6h5v14H4z" fill="#5d6d7e"/><path d="M20 20h12v4H20z" fill="#5d6d7e"/><path d="M26 27s7 7.500 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12z" fill="#2f9be6"/><path d="M39 22s4 4.300 4 7a4 4 0 0 1-8 0c0-2.700 4-7 4-7z" fill="#8bcbf7"/></svg><b>Wody</b><span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h3l2 5-2.500 1.700a12 12 0 0 0 5.800 5.800L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>44&nbsp;682&nbsp;46&nbsp;44</span></a><a href="tel:+48600973627"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="14" width="7" height="26" rx="3" fill="#cfd8e0"/><rect x="15.500" y="14" width="7" height="26" rx="3" fill="#cfd8e0"/><rect x="25" y="14" width="7" height="26" rx="3" fill="#cfd8e0"/><path d="M4 18h31v4H4zM4 32h31v4H4z" fill="#8a9aab"/><circle cx="35" cy="14" r="11" fill="#2f9be6"/><path d="M35 7v14M29 10.500l12 7M41 10.500l-12 7" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/></svg><b>Ciepła</b><span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h3l2 5-2.500 1.700a12 12 0 0 0 5.800 5.800L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>600&nbsp;973&nbsp;627</span></a></div><p class="cicho sr2">Prąd: PGE. Woda i ciepło: PGK Radomsko. Całą dobę. Drugi numer do wody: <a href="tel:+48446824737">44&nbsp;682&nbsp;47&nbsp;37</a></p><p class="uw"><b>Zerwany przewód?</b> Nie podchodź. Dzwoń 991 lub 112.</p>';
function stan(kl, ry, t, o, l) { return '<div class="stan ' + kl + '"><div class="glowka">' + RY[ry] + "<div><b>" + t + "</b><span>" + o + "</span></div></div>" + (l ? '<ul class="lista">' + l + "</ul>" : "") + "</div>"; }
var EDYCJA = false;
function adres() { try { return JSON.parse(localStorage.getItem("awarie_adres")) || null; } catch (x) { return null; } }
function rysuj() {
  $("tel").innerHTML = TEL; if (!P) return;
  var l = scal(wazne(P.l)), a = adres();
  if (a) {
    var moje = [], obok = []; l.forEach(function (x) { var r = dopasuj(x, a.m, a.u, a.nr); if (r === "tak") moje.push(wpis(x, "Twój adres")); else if (r) obok.push(wpis(x, r === "nie" ? "Inne numery" : r === "dz" ? "Sprawdź numer" : "Twoja okolica")); });
    var w = norm(a.m) === "radomsko" ? wody().filter(function (x) { var k = norm(a.u).split(" ").pop(); return !a.u || (k.length > 2 && (" " + norm(x.t + " " + x.o) + " ").indexOf(" " + k + " ") >= 0); }) : [];
    $("wynik").innerHTML = '<div class="mojadr"><h2>' + e((a.u ? a.u + (a.nr ? " " + a.nr : "") + ", " : "") + a.m) + '</h2><button type="button" class="kup dr" id="zmien">Zmień</button></div>' +
      (moje.length ? stan("zle", "prad", "Będzie przerwa w prądzie", "Dotyczy Twojego adresu.", moje.join("")) : stan("", "ok", "Prąd: bez zapowiedzi", "PGE nie zapowiada przerwy.")) +
      (norm(a.m) !== "radomsko" ? "" : w.length ? stan("wzle", "woda", "Woda lub ciepło: komunikat", "Dotyczy Twojej ulicy albo miasta.", w.map(function (x) { return wodaWpis(x); }).join("")) : wodaStan() ? "" : stan("", "ok", "Woda: bez komunikatów", "Sprawdzone 2 ostatnie tygodnie PGK.")) + swieze() + (norm(a.m) === "radomsko" ? wodaStan() : "") +
      (obok.length ? '<h3>W pobliżu</h3><ul class="lista">' + obok.join("") + "</ul>" : "");
  } else $("wynik").innerHTML = "";
  $("form").hidden = !!a && !EDYCJA;
  var gm = l.reduce(function (o, x) { x.a.forEach(function (b) { if (o.indexOf(b[0]) < 0) o.push(b[0]); }); return o; }, []).sort(function (x, y) { return x === "Radomsko" ? -1 : y === "Radomsko" ? 1 : x.localeCompare(y, "pl"); });
  if (gm.indexOf(GM) < 0) GM = "";
  var f = l.filter(function (x) { return !GM || x.a.some(function (b) { return b[0] === GM; }); });
  $("prad").innerHTML = '<div class="nag">' + "<svg viewBox=\"0 0 48 48\" aria-hidden=\"true\"><path d=\"M24 4a14 14 0 0 1 8 25.500c-1.500 1.100-2 2.500-2 4.500H18c0-2-.5-3.400-2-4.500A14 14 0 0 1 24 4z\" fill=\"#ffd23f\"/><path d=\"M18 36h12v3a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z\" fill=\"#5d6d7e\"/><path d=\"M26 9l-8 12h5l-1 8 8-12h-5z\" fill=\"#26313d\"/></svg>" + "<h2>Zapowiedziane wyłączenia</h2></div>" + swieze() + (gm.length > 1 ? '<label>Gmina<select id="gm"><option value="">Wszystkie</option>' + gm.map(function (x) { return "<option" + (x === GM ? " selected" : "") + ">" + e(x) + "</option>"; }).join("") + "</select></label>" : "") + (f.length ? '<ul class="lista">' + f.map(function (x) { return wpis(x); }).join("") + "</ul>" : '<p class="karta">Brak zapowiedzianych wyłączeń.</p>');
  var ww = wody(); $("woda").innerHTML = '<div class="nag">' + "<svg viewBox=\"0 0 48 48\" aria-hidden=\"true\"><path d=\"M6 9h15a9 9 0 0 1 9 9v3h-8v-2a2 2 0 0 0-2-2H6z\" fill=\"#8a9aab\"/><path d=\"M4 6h5v14H4z\" fill=\"#5d6d7e\"/><path d=\"M20 20h12v4H20z\" fill=\"#5d6d7e\"/><path d=\"M26 27s7 7.500 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12z\" fill=\"#2f9be6\"/><path d=\"M39 22s4 4.300 4 7a4 4 0 0 1-8 0c0-2.700 4-7 4-7z\" fill=\"#8bcbf7\"/></svg>" + "<h2>Woda i ciepło</h2></div>" + wodaStan() + (ww.length ? '<ul class="lista">' + ww.map(function (x) { return wodaWpis(x); }).join("") + "</ul>" : (wodaStan() ? "" : stan("", "ok", "Brak komunikatów o przerwach", "Sprawdzone ogłoszenia PGK z ostatnich 2 tygodni."))) + '<div class="bil">' + tel("446824644", "<svg class=\"i\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 3h3l2 5-2.500 1.700a12 12 0 0 0 5.800 5.800L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z\"/></svg>44 682 46 44") + '<a class="kup dr" target="_blank" rel="noopener" href="https://www.pgk-radomsko.pl/">Strona PGK</a></div>';
}
function ics(x) {
  function z(d) { return d.replace(/[-: ]/g, "").replace(/^(\d{8})(\d{4})\d*$/, "$1T$200"); }
  var t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Radomsko Last Minute//Brak pradu//PL", "BEGIN:VEVENT", "UID:pge-" + x.i + "@radomskolastminute.pl", "DTSTAMP:" + z(teraz()) + "Z", "DTSTART;TZID=Europe/Warsaw:" + z(x.s), "DTEND;TZID=Europe/Warsaw:" + z(x.e), "SUMMARY:Brak prądu", "DESCRIPTION:" + x.a.map(function (a) { return a[1] + " " + a[2]; }).join("\\; ").replace(/,/g, "\\,"), "BEGIN:VALARM", "TRIGGER:-PT12H", "ACTION:DISPLAY", "DESCRIPTION:Brak prądu", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/calendar" })); a.download = "brak-pradu.ics"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
}
document.addEventListener("click", function (x) { var b = x.target.closest("[data-ics]"); if (b) ics(P.l.filter(function (y) { return y.i === +b.dataset.ics; })[0]); });
document.addEventListener("change", function (x) { if (x.target.id === "gm") { GM = x.target.value; rysuj(); $("gm").focus(); } });
function ulice() { var k = Object.keys(U).filter(function (m) { return norm(m) === norm($("m").value); })[0]; $("lu").innerHTML = (U[k] || []).map(function (u) { return '<option value="' + e(u) + '">'; }).join(""); }
$("m").addEventListener("input", ulice);
$("form").addEventListener("submit", function (x) { x.preventDefault(); var a = { m: $("m").value.trim(), u: $("u").value.trim(), nr: $("nr").value.trim() }; try { localStorage.setItem("awarie_adres", JSON.stringify(a)); } catch (y) { adres = function () { return a; }; } EDYCJA = false; rysuj(); scrollTo(0, 0); });
document.addEventListener("click", function (x) { if (x.target.id === "zmien") { EDYCJA = true; rysuj(); scrollTo(0, 0); $("u").focus(); } });
(function () { var a = adres(); if (a) { $("m").value = a.m; $("u").value = a.u; $("nr").value = a.nr; } })();

function skroc(j) { return j.filter(function (x) { return !x.revoked && (x.addresses || []).some(function (a) { return a.teryt && a.teryt.countyCode === "1012"; }); }).map(function (x) { return { i: x.id, t: x.type, s: x.startAt, e: x.stopAt, a: x.addresses.filter(function (a) { return a.teryt.countyCode === "1012"; }).map(function (a) { return [a.teryt.communeName, a.teryt.cityName, a.teryt.streetName || "", a.numbers || ""]; }) }; }); }
function zywe() {
  var t = teraz(), q = new URLSearchParams([["startAtTo", plus(t, 45) + " 23:59:59"], ["stopAtFrom", t + ":00"], ["types[]", "1"], ["types[]", "2"]]), c = window.AbortController ? new AbortController() : null; if (c) setTimeout(function () { c.abort(); }, 12000);
  return fetch(API + q, c ? { signal: c.signal } : {}).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (!Array.isArray(j)) throw 0; P = { kiedy: t, l: skroc(j) }; STAN = "zywe"; rysuj(); });
}
function plik(n) { return fetch(n).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
function start() { return zywe().catch(function () { return plik("prad.json").then(function (d) { P = d; STAN = "kopia"; rysuj(); }).catch(function () { $("wynik").innerHTML = '<p class="uw">Nie udało się wczytać danych. Sprawdź internet.</p>'; }); }); }
plik("ulice.json").then(function (d) { U = d; $("lm").innerHTML = Object.keys(U).map(function (m) { return '<option value="' + e(m) + '">'; }).join(""); ulice(); }).catch(function () { });
plik("woda.json").then(function (d) { W = d; rysuj(); }).catch(function () { }); rysuj(); start();
var ost = Date.now(); document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - ost > 6e5) { ost = Date.now(); start(); } });
function pokaz() { var v = location.hash.replace(/^#(z-)?/, ""), z = ["adres", "prad", "woda", "pomoc"]; if (z.indexOf(v) < 0) v = "adres"; z.forEach(function (x) { $(x).hidden = x !== v; }); document.querySelectorAll("nav button").forEach(function (b) { if (b.dataset.v === v) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
document.querySelector("nav").addEventListener("click", function (x) { var b = x.target.closest("button"); if (b) { location.hash = "z-" + b.dataset.v; scrollTo(0, 0); } }); addEventListener("hashchange", pokaz); pokaz();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
