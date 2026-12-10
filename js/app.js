// PARKO 2.4.0 - interfejs aplikacji
import {
  WERSJA, MAX_POJAZDOW,
  kosztSesjiGrosze, zastosujZnizke, czyPrzedluzenieDozwolone,
  walidujDoladowanie, walidujNumer, normalizujNumer, formatZl,
} from "./pricing.js";

const KLUCZ_STANU = "parko-stan";
const KLUCZ_ZEGARA = "parko-teraz";

const UZYTKOWNICY = {
  "test.kierowca": { haslo: "Parko2024!", saldoGr: 4250, pojazdy: ["KR4K21J"], karta: null },
  "test.mieszkaniec": { haslo: "Parko2024!", saldoGr: 10000, pojazdy: ["KR7MX20"], karta: { numer: "M-00412", strefa: "B" } },
};

const $ = (id) => document.getElementById(id);

// ---------- Zegar (tryb testowy: ?teraz=RRRR-MM-DDTGG:MM, ?teraz=off) ----------
function obsluzParametry() {
  const p = new URLSearchParams(location.search);
  if (p.get("reset") === "1") {
    localStorage.removeItem(KLUCZ_STANU);
    localStorage.removeItem(KLUCZ_ZEGARA);
  }
  const teraz = p.get("teraz");
  if (teraz === "off") localStorage.removeItem(KLUCZ_ZEGARA);
  else if (teraz) localStorage.setItem(KLUCZ_ZEGARA, teraz);
}

function teraz() {
  const zapisany = localStorage.getItem(KLUCZ_ZEGARA);
  if (zapisany) {
    const d = new Date(zapisany);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const d = new Date();
  d.setSeconds(0, 0);
  return d;
}

// ---------- Stan ----------
function wczytajStan() {
  try {
    const s = JSON.parse(localStorage.getItem(KLUCZ_STANU));
    if (s && s.konta) return s;
  } catch (e) { /* stan uszkodzony: zaczynamy od nowa */ }
  const konta = {};
  for (const [login, u] of Object.entries(UZYTKOWNICY)) {
    konta[login] = { saldoGr: u.saldoGr, pojazdy: [...u.pojazdy], karta: u.karta, sesja: null };
  }
  return { zalogowany: null, konta };
}

let stan = wczytajStan();
const zapisz = () => localStorage.setItem(KLUCZ_STANU, JSON.stringify(stan));
const konto = () => stan.konta[stan.zalogowany];

// ---------- Pomocnicze ----------
const gg = (d) => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
const dodajMin = (d, m) => new Date(d.getTime() + m * 60000);

function komunikat(id, tekst, ok = false) {
  const el = $(id);
  el.textContent = tekst;
  el.classList.toggle("ok", ok);
}

function pokazEkran(nazwa) {
  for (const id of ["ekran-logowania", "ekran-start", "ekran-sesja", "ekran-portfel", "ekran-pojazdy"]) {
    $(id).classList.toggle("ukryty", id !== nazwa);
  }
  const zalogowany = Boolean(stan.zalogowany);
  $("nawigacja").classList.toggle("ukryty", !zalogowany);
  $("btn-wyloguj").classList.toggle("ukryty", !zalogowany);
  $("zalogowany-jako").classList.toggle("ukryty", !zalogowany);
  $("zalogowany-jako").textContent = zalogowany ? stan.zalogowany : "";
  $("nav-postoj").classList.toggle("aktywny", nazwa === "ekran-start" || nazwa === "ekran-sesja");
  $("nav-portfel").classList.toggle("aktywny", nazwa === "ekran-portfel");
  $("nav-pojazdy").classList.toggle("aktywny", nazwa === "ekran-pojazdy");
}

// ---------- Logowanie ----------
function zaloguj() {
  const login = $("login").value.trim();
  const haslo = $("haslo").value;
  const u = UZYTKOWNICY[login];
  if (!u || u.haslo !== haslo) {
    komunikat("komunikat-logowania", "Nieprawidłowy login lub hasło");
    return;
  }
  stan.zalogowany = login;
  zapisz();
  komunikat("komunikat-logowania", "");
  przejdzDoPostoju();
}

function wyloguj() {
  stan.zalogowany = null;
  zapisz();
  $("haslo").value = "";
  pokazEkran("ekran-logowania");
}

// ---------- M-03 Rozpocznij postój ----------
function wybranaStrefa() {
  return $("strefa-b").checked ? "B" : "A";
}

function wyliczKosztStartu() {
  const minuty = Number($("czas").value);
  const strefa = wybranaStrefa();
  const start = teraz();
  const { grosze, platneMinuty } = kosztSesjiGrosze(start, minuty, strefa);
  return { minuty, strefa, start, platneMinuty, grosze: zastosujZnizke(grosze, strefa, konto().karta) };
}

function odswiezStart() {
  const k = konto();
  const wybor = $("pojazd").value;
  $("pojazd").innerHTML = "";
  const pusta = new Option("Wybierz pojazd (np. WX 1234A)", "");
  $("pojazd").add(pusta);
  for (const nr of k.pojazdy) $("pojazd").add(new Option(nr, nr));
  if (k.pojazdy.includes(wybor)) $("pojazd").value = wybor;
  else if (k.pojazdy.length === 1) $("pojazd").value = k.pojazdy[0];

  const w = wyliczKosztStartu();
  $("czas-wartosc").textContent = w.minuty + " min";
  $("godzina-konca").textContent = "Koniec: " + gg(dodajMin(w.start, w.minuty));
  $("saldo").textContent = "Saldo portfela: " + formatZl(k.saldoGr);

  let mozna = Boolean($("pojazd").value);
  if (w.platneMinuty === 0) {
    $("pole-koszt").textContent = "Postój bezpłatny";
    mozna = false;
    komunikat("komunikat-start", "");
  } else {
    $("pole-koszt").textContent = formatZl(w.grosze);
    if (w.grosze > k.saldoGr) {
      mozna = false;
      komunikat("komunikat-start", "Niewystarczające saldo portfela");
    } else {
      komunikat("komunikat-start", "");
    }
  }
  $("btn-start-session").disabled = !mozna;
}

function rozpocznijPostoj() {
  const k = konto();
  const w = wyliczKosztStartu();
  if (!$("pojazd").value || w.platneMinuty === 0 || w.grosze > k.saldoGr) return;
  k.saldoGr -= w.grosze;
  k.sesja = {
    pojazd: $("pojazd").value,
    strefa: w.strefa,
    start: w.start.toISOString(),
    minuty: w.minuty,
    pobranoGr: w.grosze,
    status: "AKTYWNA",
  };
  zapisz();
  komunikat("komunikat-sesja", "Postój rozpoczęty", true);
  pokazSesje();
}

// ---------- Trwająca sesja ----------
function pokazSesje() {
  const s = konto().sesja;
  const koniec = dodajMin(new Date(s.start), s.minuty);
  if (s.status === "AKTYWNA" && teraz() >= koniec) {
    s.status = "ZAKOŃCZONA";
    zapisz();
  }
  $("status-sesji").textContent = s.status;
  $("sesja-pojazd").textContent = s.pojazd;
  $("sesja-strefa").textContent = s.strefa;
  $("koniec-sesji").textContent = gg(koniec);
  $("sesja-koszt").textContent = formatZl(s.pobranoGr);
  const aktywna = s.status === "AKTYWNA";
  $("akcje-sesji").classList.toggle("ukryty", !aktywna);
  $("btn-nowa-sesja").classList.toggle("ukryty", aktywna);
  pokazEkran("ekran-sesja");
}

function przedluzPostoj() {
  const k = konto();
  const s = k.sesja;
  const dodatkowe = Number($("przedluzenie").value);
  if (!czyPrzedluzenieDozwolone(s.strefa, s.minuty, dodatkowe)) {
    komunikat("komunikat-sesja", "Przekroczony limit 4 h w strefie A");
    return;
  }
  const start = new Date(s.start);
  const { grosze } = kosztSesjiGrosze(start, dodatkowe, s.strefa, s.minuty);
  const doZaplaty = zastosujZnizke(grosze, s.strefa, k.karta);
  if (doZaplaty > k.saldoGr) {
    komunikat("komunikat-sesja", "Niewystarczające saldo portfela");
    return;
  }
  k.saldoGr -= doZaplaty;
  s.minuty += dodatkowe;
  s.pobranoGr += doZaplaty;
  zapisz();
  pokazSesje();
  komunikat("komunikat-sesja", "Przedłużono o " + dodatkowe + " min", true);
}

function zakonczPostoj() {
  const k = konto();
  const s = k.sesja;
  const start = new Date(s.start);
  const uplynelo = Math.ceil((teraz() - start) / 60000);
  const faktyczne = Math.min(s.minuty, Math.max(15, uplynelo));
  const { grosze } = kosztSesjiGrosze(start, faktyczne, s.strefa);
  const naleznosc = zastosujZnizke(grosze, s.strefa, k.karta);
  const zwrot = Math.max(0, s.pobranoGr - naleznosc);
  k.saldoGr += zwrot;
  s.pobranoGr -= zwrot;
  s.minuty = faktyczne;
  s.status = "ZAKOŃCZONA";
  zapisz();
  pokazSesje();
  komunikat("komunikat-sesja", "Rozliczono " + formatZl(naleznosc) + ", zwrot " + formatZl(zwrot), true);
}

function przejdzDoPostoju() {
  const s = konto().sesja;
  if (s && s.status === "AKTYWNA") {
    pokazSesje();
  } else {
    odswiezStart();
    pokazEkran("ekran-start");
  }
}

// ---------- Portfel ----------
function odswiezPortfel() {
  $("saldo-portfel").textContent = formatZl(konto().saldoGr);
}

function doladuj() {
  const k = konto();
  const tekst = $("kwota-doladowania").value.trim().replace(",", ".");
  const kwota = tekst === "" ? NaN : Number(tekst);
  const wynik = walidujDoladowanie(kwota, k.saldoGr / 100);
  if (wynik.ok) {
    k.saldoGr += Math.round(kwota * 100);
    zapisz();
    $("kwota-doladowania").value = "";
  }
  odswiezPortfel();
  komunikat("komunikat-portfel", wynik.komunikat, wynik.ok);
}

// ---------- Pojazdy ----------
function odswiezPojazdy() {
  const lista = $("lista-pojazdow");
  lista.innerHTML = "";
  for (const nr of konto().pojazdy) {
    const li = document.createElement("li");
    li.textContent = nr;
    li.dataset.nr = nr;
    lista.appendChild(li);
  }
}

function dodajPojazd() {
  const k = konto();
  const nr = normalizujNumer($("nr-rej").value);
  if (k.pojazdy.length >= MAX_POJAZDOW) {
    komunikat("komunikat-pojazdy", "Na koncie można zapisać maksymalnie 3 pojazdy");
    return;
  }
  if (!walidujNumer(nr)) {
    komunikat("komunikat-pojazdy", "Numer rejestracyjny musi mieć od 4 do 8 liter lub cyfr");
    return;
  }
  if (k.pojazdy.includes(nr)) {
    komunikat("komunikat-pojazdy", "Ten pojazd jest już zapisany");
    return;
  }
  k.pojazdy.push(nr);
  zapisz();
  $("nr-rej").value = "";
  odswiezPojazdy();
  komunikat("komunikat-pojazdy", "Pojazd dodany", true);
}

// ---------- Start ----------
function init() {
  obsluzParametry();
  stan = wczytajStan();
  $("wersja").textContent = "PARKO " + WERSJA;
  const zegar = localStorage.getItem(KLUCZ_ZEGARA);
  $("czas-testowy").textContent = zegar ? "Czas testowy: " + zegar.replace("T", " ") : "";

  $("btn-zaloguj").addEventListener("click", zaloguj);
  $("haslo").addEventListener("keydown", (e) => { if (e.key === "Enter") zaloguj(); });
  $("btn-wyloguj").addEventListener("click", wyloguj);

  $("nav-postoj").addEventListener("click", przejdzDoPostoju);
  $("nav-portfel").addEventListener("click", () => { odswiezPortfel(); komunikat("komunikat-portfel", ""); pokazEkran("ekran-portfel"); });
  $("nav-pojazdy").addEventListener("click", () => { odswiezPojazdy(); komunikat("komunikat-pojazdy", ""); pokazEkran("ekran-pojazdy"); });
  $("link-dodaj-pojazd").addEventListener("click", () => $("nav-pojazdy").click());
  $("link-doladuj").addEventListener("click", () => $("nav-portfel").click());

  for (const id of ["pojazd", "strefa-a", "strefa-b", "czas"]) {
    $(id).addEventListener("input", odswiezStart);
    $(id).addEventListener("change", odswiezStart);
  }
  $("btn-start-session").addEventListener("click", rozpocznijPostoj);
  $("btn-extend-session").addEventListener("click", przedluzPostoj);
  $("btn-stop-session").addEventListener("click", zakonczPostoj);
  $("btn-nowa-sesja").addEventListener("click", () => { konto().sesja = null; zapisz(); komunikat("komunikat-sesja", ""); przejdzDoPostoju(); });
  $("kwota-doladowania").addEventListener("keydown", (e) => { if (e.key === "Enter") doladuj(); });
  $("btn-doladuj").addEventListener("click", doladuj);
  $("btn-dodaj-pojazd").addEventListener("click", dodajPojazd);

  if (stan.zalogowany && stan.konta[stan.zalogowany]) przejdzDoPostoju();
  else pokazEkran("ekran-logowania");
}

init();
