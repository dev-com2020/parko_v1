// Testy jednostkowe cennika. Uruchomienie: node --test tests/unit/
import { test } from "node:test";
import assert from "node:assert/strict";
import { kosztSesjiGrosze, formatZl } from "../../js/pricing.js";

const sroda10 = new Date(2026, 11, 9, 10, 0); // środa 9.12.2026, 10:00

test("strefa A, 60 min w dzień roboczy = 5,00 zł", () => {
  const { grosze } = kosztSesjiGrosze(sroda10, 60, "A");
  assert.equal(formatZl(grosze), "5,00 zł");
});

test("strefa B, 60 min w dzień roboczy = 3,00 zł", () => {
  const { grosze } = kosztSesjiGrosze(sroda10, 60, "B");
  assert.equal(formatZl(grosze), "3,00 zł");
});
