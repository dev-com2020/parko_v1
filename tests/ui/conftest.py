"""Wspólne fixture'y dla testów UI (pytest + Playwright).

Uruchomienie:  pytest tests/ui --base-url http://localhost:8000
"""
import pytest

LOGIN = "test.kierowca"
HASLO = "Parko2024!"


@pytest.fixture
def otworz(page, base_url):
    """Otwiera aplikację z czystym stanem i opcjonalnym czasem testowym.

    Przykład: otworz("2026-12-09T10:00")
    """
    def _otworz(teraz=None):
        page.goto(f"{base_url}/?reset=1&teraz=off")
        if teraz:
            page.goto(f"{base_url}/?teraz={teraz}")
        return page
    return _otworz


@pytest.fixture
def zaloguj(page):
    def _zaloguj(login=LOGIN, haslo=HASLO):
        page.fill("#login", login)
        page.fill("#haslo", haslo)
        page.click("#btn-zaloguj")
        return page
    return _zaloguj


@pytest.fixture
def ustaw_czas(page):
    """Ustawia suwak czasu postoju (input type=range) na podaną liczbę minut."""
    def _ustaw(minuty):
        page.locator("#czas").evaluate(
            "(el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }",
            str(minuty),
        )
    return _ustaw
