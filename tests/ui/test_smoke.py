"""Testy dymne PARKO. Punkt wyjścia do ćwiczeń z automatyzacji."""
from playwright.sync_api import expect


def test_logowanie_pokazuje_ekran_startu(otworz, zaloguj, page):
    otworz("2026-12-09T10:00")
    zaloguj()
    expect(page.locator("#ekran-start h1")).to_have_text("Rozpocznij postój")
    expect(page.locator("#saldo")).to_have_text("Saldo portfela: 42,50 zł")


def test_bledne_haslo(otworz, zaloguj, page):
    otworz()
    zaloguj(haslo="zle-haslo")
    expect(page.locator("#komunikat-logowania")).to_have_text("Nieprawidłowy login lub hasło")


def test_koszt_90_min_strefa_a_w_srode(otworz, zaloguj, ustaw_czas, page):
    otworz("2026-12-09T10:00")  # środa
    zaloguj()
    page.check("#strefa-a")
    ustaw_czas(90)
    expect(page.locator("#pole-koszt")).to_have_text("8,00 zł")
