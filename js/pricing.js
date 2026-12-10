// PARKO 2.4.0 - logika cennika i walidacji (REQ-02 ... REQ-10)
// Moduł ES: używa go strona (app.js) i testy jednostkowe (tests/unit).

export const WERSJA = "2.4.0";

// REQ-03: stawki w groszach za kolejne godziny sesji
const STAWKI_A = [500, 600, 700, 700];
const STAWKA_B = 300;

export const LIMIT_A_MIN = 240; // REQ-05
export const MIN_CZAS_MIN = 15; // REQ-04
export const DOLADOWANIE_MIN = 20; // REQ-08
export const DOLADOWANIE_MAX = 500; // REQ-08
export const SALDO_MAX = 1000; // REQ-08
export const MAX_POJAZDOW = 3; // REQ-09

// REQ-02: czy dana minuta jest płatna w danej strefie
export function czyMinutaPlatna(data, strefa) {
  const dzien = data.getDay(); // 0 = niedziela, 6 = sobota
  const minuta = data.getHours() * 60 + data.getMinutes();
  if (dzien <= 5) {
    // dni robocze 8:00-18:00
    return minuta >= 480 && minuta < 1080;
  }
  if (dzien === 6) {
    // sobota 9:00-14:00
    return minuta >= 540 && minuta < 840;
  }
  return false;
}

function stawkaGodziny(strefa, indeksGodziny) {
  if (strefa === "A") {
    return STAWKI_A[Math.min(indeksGodziny, STAWKI_A.length - 1)];
  }
  return STAWKA_B;
}

// REQ-03, REQ-04: koszt sesji w groszach (wynik zaokrąglony do grosza)
// start: Date, minuty: liczba minut sesji, strefa: "A" | "B"
// odMinuty: od której minuty sesji liczyć (dla przedłużeń)
export function kosztSesjiGrosze(start, minuty, strefa, odMinuty = 0) {
  let suma = 0;
  let platnych = 0;
  for (let i = odMinuty; i < odMinuty + minuty; i++) {
    const chwila = new Date(start.getTime() + i * 60000);
    if (czyMinutaPlatna(chwila, strefa)) {
      suma += stawkaGodziny(strefa, Math.floor(i / 60)) / 60;
      platnych++;
    }
  }
  return { grosze: Math.round(suma), platneMinuty: platnych };
}

// REQ-10: zniżka 50% w strefie przypisanej do karty mieszkańca
export function zastosujZnizke(grosze, strefa, kartaMieszkanca) {
  if (kartaMieszkanca && kartaMieszkanca.strefa === strefa) {
    return Math.round(grosze / 2);
  }
  return grosze;
}

// REQ-05, REQ-06: czy przedłużenie mieści się w limicie
export function czyPrzedluzenieDozwolone(strefa, obecneMinuty, dodatkoweMinuty) {
  if (strefa !== "A") return true;
  return obecneMinuty + dodatkoweMinuty <= LIMIT_A_MIN;
}

// REQ-08: walidacja doładowania portfela (kwoty w złotych)
export function walidujDoladowanie(kwotaZl, saldoZl) {
  if (Number.isNaN(kwotaZl)) {
    return { ok: false, komunikat: "Podaj kwotę doładowania" };
  }
  if (kwotaZl <= DOLADOWANIE_MIN || kwotaZl > DOLADOWANIE_MAX) {
    return { ok: false, komunikat: "Kwota doładowania musi wynosić od 20 do 500 zł" };
  }
  if (Math.round((saldoZl + kwotaZl) * 100) > SALDO_MAX * 100) {
    return { ok: false, komunikat: "Saldo portfela nie może przekroczyć 1000 zł" };
  }
  return { ok: true, komunikat: "Portfel doładowany" };
}

// REQ-09: walidacja numeru rejestracyjnego (spacje są usuwane)
export function normalizujNumer(numer) {
  return String(numer).replace(/\s+/g, "").toUpperCase();
}

export function walidujNumer(numer) {
  return /^[A-Z0-9]{4,8}$/.test(normalizujNumer(numer));
}

export function formatZl(grosze) {
  return (grosze / 100).toFixed(2).replace(".", ",") + " zł";
}
