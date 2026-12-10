"""Biblioteka słów kluczowych PARKO dla Robot Framework (Playwright, Python).

Słowa kluczowe odpowiadają bibliotece z podręcznika (ćwiczenie 5.1).
Adres aplikacji: zmienna środowiskowa PARKO_URL (domyślnie http://localhost:8000/).
"""
import os

from playwright.sync_api import TimeoutError as PlaywrightTimeout
from playwright.sync_api import sync_playwright
from robot.api.deco import keyword, library

TIMEOUT_MS = 5000


@library(scope="SUITE")
class parko_keywords:
    def __init__(self):
        self._pw = None
        self._browser = None
        self.page = None
        self.url = os.environ.get("PARKO_URL", "http://localhost:8000/")
        if not self.url.endswith("/"):
            self.url += "/"

    def _element(self, id_elementu):
        loc = self.page.locator(f"#{id_elementu}")
        try:
            loc.wait_for(state="attached", timeout=TIMEOUT_MS)
        except PlaywrightTimeout:
            raise AssertionError(f"ElementNotFound: id={id_elementu}") from None
        return loc

    @keyword("Otwórz aplikację")
    def otworz_aplikacje(self, nazwa="PARKO"):
        headless = os.environ.get("HEADLESS", "1") != "0"
        self._pw = sync_playwright().start()
        self._browser = self._pw.chromium.launch(headless=headless)
        self.page = self._browser.new_page()
        self.page.goto(self.url + "?reset=1&teraz=off")

    @keyword("Zamknij aplikację")
    def zamknij_aplikacje(self):
        if self._browser:
            self._browser.close()
        if self._pw:
            self._pw.stop()

    @keyword("Ustaw datę systemową")
    def ustaw_date_systemowa(self, data, godzina):
        self.page.goto(f"{self.url}?teraz={data}T{godzina}")

    @keyword("Zaloguj")
    def zaloguj(self, login, haslo):
        self._element("login").fill(login)
        self._element("haslo").fill(haslo)
        self._element("btn-zaloguj").click()

    @keyword("Wybierz pojazd")
    def wybierz_pojazd(self, nr_rej):
        self._element("pojazd").select_option(nr_rej)

    @keyword("Wybierz strefę")
    def wybierz_strefe(self, strefa):
        self._element(f"strefa-{strefa.lower()}").check()

    @keyword("Ustaw czas")
    def ustaw_czas(self, minuty):
        self._element("czas").evaluate(
            "(el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }",
            str(minuty),
        )

    @keyword("Sprawdź tekst")
    def sprawdz_tekst(self, id_elementu, tekst):
        aktualny = self._element(id_elementu).inner_text().strip()
        if aktualny != tekst:
            raise AssertionError(f'oczekiwano "{tekst}", otrzymano "{aktualny}"')

    @keyword("Kliknij")
    def kliknij(self, id_elementu):
        self._element(id_elementu).click(timeout=TIMEOUT_MS)

    @keyword("Sprawdź status sesji")
    def sprawdz_status_sesji(self, status):
        self.sprawdz_tekst("status-sesji", status)

    @keyword("Przedłuż o")
    def przedluz_o(self, minuty):
        self._element("przedluzenie").select_option(str(minuty))
        self._element("btn-extend-session").click()

    @keyword("Zatrzymaj sesję")
    def zatrzymaj_sesje(self):
        self._element("btn-stop-session").click()

    @keyword("Doładuj portfel")
    def doladuj_portfel(self, kwota):
        self._element("nav-portfel").click()
        self._element("kwota-doladowania").fill(str(kwota))
        self._element("btn-doladuj").click()
