// A CAPEX kalkulátor tesztje. Futtatás:  pnpm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { capexSzamol, HAVI_FEJLESZTESI_KOLTSEG_FT } from "./capex-kalkulator.ts";

test("3 hónap fejlesztés 2 400 000 Ft", () => {
  const e = capexSzamol(3);
  assert.equal(e.ok, true);
  if (!e.ok) return;
  assert.equal(e.capex_ft, 2400000);
  assert.equal(e.capex_ft, 3 * HAVI_FEJLESZTESI_KOLTSEG_FT);
});

test("ugyanarra a hónapszámra mindig ugyanazt adja", () => {
  assert.deepEqual(capexSzamol(5), capexSzamol(5));
});

test("hiányzó hónapszámnál nem találgat", () => {
  assert.equal(capexSzamol(null).ok, false);
});

test("nulla vagy negatív hónapszámot visszautasít", () => {
  assert.equal(capexSzamol(0).ok, false);
  assert.equal(capexSzamol(-2).ok, false);
});
