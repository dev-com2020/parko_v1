# PARKO Web 2.4.0

Aplikacja szkoleniowa do ćwiczeń z testowania z wykorzystaniem AI (szkolenie **AI w testowaniu oprogramowania**).
PARKO to fikcyjna aplikacja do opłacania parkowania w fikcyjnym mieście Borowina. Implementuje specyfikację
REQ-01...REQ-11 i makietę M-03 z podręcznika z ćwiczeniami.

Aplikacja jest celowo niedoskonała: zawiera defekty, które mają wykryć Wasze testy. Wszystkie dane są fikcyjne
i zapisują się wyłącznie w przeglądarce (localStorage).

## Uruchomienie

**Wersja online (GitHub Pages):** adres poda trener.

**Lokalnie** (wystarczy Python 3):

```bash
git clone <adres repozytorium>
cd parko-web
python -m http.server 8000
```

Otwórz http://localhost:8000

## Konta testowe

| Login | Hasło | Saldo | Pojazdy | Karta mieszkańca |
| --- | --- | --- | --- | --- |
| test.kierowca | Parko2024! | 42,50 zł | KR4K21J | brak |
| test.mieszkaniec | Parko2024! | 100,00 zł | KR7MX20 | M-00412, strefa B |

## Tryb testowy

Parametry adresu URL:

| Parametr | Działanie |
| --- | --- |
| `?teraz=2026-12-12T10:00` | Ustawia i zatrzymuje zegar aplikacji na podanej dacie i godzinie (czas lokalny) |
| `?teraz=off` | Przywraca prawdziwy zegar |
| `?reset=1` | Czyści stan: salda, pojazdy, sesje, zalogowanego użytkownika |

Parametry można łączyć, np. `?reset=1&teraz=2026-12-09T10:00`. Aktywny czas testowy widać w stopce.

## Struktura

```
index.html            ekrany: logowanie, Rozpocznij postój (M-03), sesja, portfel, pojazdy
css/style.css
js/pricing.js         cennik i walidacje (REQ-02...REQ-10), moduł ES
js/app.js             logika interfejsu
tests/unit/           testy jednostkowe cennika (Node.js)
tests/ui/             testy UI: pytest + Playwright
tests/robot/          testy keyword-driven: Robot Framework + biblioteka słów kluczowych PARKO
```

## Testy

Instalacja (Python 3.10+):

```bash
pip install -r requirements.txt
playwright install chromium
```

Aplikacja musi działać (lokalnie albo online). Poniżej adres lokalny; dla wersji online podstaw adres GitHub Pages.

**Testy UI (pytest + Playwright)**

```bash
pytest tests/ui --base-url http://localhost:8000
```

Podgląd przeglądarki: dodaj `--headed`. Nagrywanie kroków do nauki lokatorów: `playwright codegen http://localhost:8000`.

**Testy keyword-driven (Robot Framework)**

```bash
cd tests/robot
PARKO_URL=http://localhost:8000 robot regresja_start.robot
```

W Windows (PowerShell): `$env:PARKO_URL="http://localhost:8000"; robot regresja_start.robot`.
Okno przeglądarki: ustaw `HEADLESS=0`. Raport: `report.html` w katalogu uruchomienia.

Słowa kluczowe biblioteki `parko_keywords.py`: Otwórz aplikację, Zamknij aplikację, Ustaw datę systemową,
Zaloguj, Wybierz pojazd, Wybierz strefę, Ustaw czas, Sprawdź tekst, Kliknij, Sprawdź status sesji,
Przedłuż o, Zatrzymaj sesję, Doładuj portfel.

Skrypty w `regresja_start.robot` napisano dla wersji 2.3. Ich naprawa jest częścią ćwiczeń.

**Testy jednostkowe (Node.js 18+)**

```bash
node --test tests/unit/pricing.test.mjs
```

## Licencja

MIT. Materiał szkoleniowy, nie do użytku produkcyjnego.
