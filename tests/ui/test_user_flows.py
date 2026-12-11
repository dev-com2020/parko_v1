"""Testy głównych przepływów użytkownika w aplikacji PARKO."""
from playwright.sync_api import expect


def test_mieszkaniec_dostaje_znizke_w_swojej_strefie(otworz, zaloguj, page):
    otworz("2026-12-09T10:00")
    zaloguj(login="test.mieszkaniec")

    page.check("#strefa-b")

    expect(page.locator("#pole-koszt")).to_have_text("1,50 zł")
    expect(page.locator("#btn-start-session")).to_be_enabled()


def test_rozpoczecie_i_zakonczenie_postoju(otworz, zaloguj, ustaw_czas, page):
    otworz("2026-12-09T10:00")
    zaloguj()
    page.check("#strefa-a")
    ustaw_czas(60)

    page.click("#btn-start-session")
    expect(page.locator("#status-sesji")).to_have_text("AKTYWNA")
    expect(page.locator("#sesja-koszt")).to_have_text("5,00 zł")

    page.click("#btn-stop-session")
    expect(page.locator("#status-sesji")).to_have_text("ZAKOŃCZONA")
    expect(page.locator("#btn-nowa-sesja")).to_be_visible()
    expect(page.locator("#komunikat-sesja")).to_contain_text("Rozliczono")


def test_przedluzenie_postoju_aktualizuje_koniec_i_koszt(otworz, zaloguj, page):
    otworz("2026-12-09T10:00")
    zaloguj()
    page.click("#btn-start-session")

    page.select_option("#przedluzenie", "15")
    page.click("#btn-extend-session")

    expect(page.locator("#koniec-sesji")).to_have_text("11:15")
    expect(page.locator("#sesja-koszt")).to_have_text("6,50 zł")
    expect(page.locator("#komunikat-sesja")).to_have_text("Przedłużono o 15 min")


def test_poprawne_doladowanie_portfela(otworz, zaloguj, page):
    otworz()
    zaloguj()
    page.click("#nav-portfel")

    page.fill("#kwota-doladowania", "50,00")
    page.click("#btn-doladuj")

    expect(page.locator("#saldo-portfel")).to_have_text("92,50 zł")
    expect(page.locator("#komunikat-portfel")).to_have_text("Portfel doładowany")


def test_kwota_graniczna_doladowania_jest_odrzucana(otworz, zaloguj, page):
    otworz()
    zaloguj()
    page.click("#nav-portfel")

    page.fill("#kwota-doladowania", "20")
    page.click("#btn-doladuj")

    expect(page.locator("#saldo-portfel")).to_have_text("42,50 zł")
    expect(page.locator("#komunikat-portfel")).to_have_text(
        "Kwota doładowania musi wynosić od 20 do 500 zł"
    )


def test_dodanie_pojazdu_normalizuje_numer_rejestracyjny(otworz, zaloguj, page):
    otworz()
    zaloguj()
    page.click("#nav-pojazdy")

    page.fill("#nr-rej", "wx 1234a")
    page.click("#btn-dodaj-pojazd")

    expect(page.locator("#lista-pojazdow")).to_contain_text("WX1234A")
    expect(page.locator("#komunikat-pojazdy")).to_have_text("Pojazd dodany")


def test_wylogowanie_wraca_do_logowania(otworz, zaloguj, page):
    otworz()
    zaloguj()

    page.click("#btn-wyloguj")

    expect(page.locator("#ekran-logowania")).to_be_visible()
    expect(page.locator("#ekran-start")).to_be_hidden()
