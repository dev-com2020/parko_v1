*** Settings ***
Documentation     Regresja PARKO: rozpoczęcie, przedłużenie i zatrzymanie postoju.
...               Skrypty napisane dla wersji 2.3 (Materiał E w podręczniku).
Library           parko_keywords.py
Test Setup        Otwórz aplikację    PARKO
Test Teardown     Zamknij aplikację

*** Test Cases ***
REG-121 Start postoju, przycisk Start
    Ustaw datę systemową    2026-12-09    10:00
    Zaloguj                 test.kierowca    Parko2024!
    Wybierz pojazd          KR4K21J
    Wybierz strefę          A
    Ustaw czas              90
    Sprawdź tekst           pole-koszt    8,00 zł
    Kliknij                 btn-start
    Sprawdź status sesji    AKTYWNA

REG-122 Przedłużenie o 15 min
    Ustaw datę systemową    2026-12-09    10:00
    Zaloguj                 test.kierowca    Parko2024!
    Wybierz pojazd          KR4K21J
    Wybierz strefę          A
    Ustaw czas              60
    Kliknij                 btn-start
    Przedłuż o              15
    Sprawdź tekst           koniec-sesji    11:15
    Sprawdź tekst           sesja-koszt    6,50 zł

REG-125 Zatrzymanie postoju
    Ustaw datę systemową    2026-12-09    10:00
    Zaloguj                 test.kierowca    Parko2024!
    Wybierz pojazd          KR4K21J
    Wybierz strefę          A
    Ustaw czas              60
    Kliknij                 btn-start
    Zatrzymaj sesję
    Sprawdź status sesji    ZAKOŃCZONA
    Sprawdź tekst           sesja-koszt    1,25 zł
