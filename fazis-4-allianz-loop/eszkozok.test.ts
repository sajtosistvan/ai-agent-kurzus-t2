import { test } from "node:test";
import assert from "node:assert/strict";
import { capexSzamol } from "../capex-kalkulator.ts";
import { eszkozFuttat } from "./eszkozok.ts";

const oraiEset = {
  metrika: "megterules_ido",
  ora_koltseg_ft: 6000,
  perc_per_tranzakcio: 5,
  tranzakcio_per_ho: 1200,
  atvett_arany: 0.7,
  ai_koltseg_per_ho_ft: 40000,
  egyszeri_koltseg_ft: 2_400_000,
  fejlesztes_honap: 3,
  felfutas_honap: 4,
};

test("a capex_szamol a gyökér kalkulátorát hívja", () => {
  const e = eszkozFuttat("capex_szamol", { fejlesztes_honap: 3 });
  assert.deepEqual(e, capexSzamol(3));
  assert.equal(e.ok && e.capex_ft, 2_400_000);
});

test("hiányzó vagy szöveges hónapszámnál nem találgat", () => {
  assert.equal(eszkozFuttat("capex_szamol", {}).ok, false);
  assert.equal(eszkozFuttat("capex_szamol", { fejlesztes_honap: "3" }).ok, false);
  assert.equal(eszkozFuttat("capex_szamol", null).ok, false);
});

test("a roi_szamol az órai esetre 11 hónapot ad", () => {
  const e = eszkozFuttat("roi_szamol", oraiEset);
  assert.equal(e.ok, true);
  assert.equal(e.ertek, 11);
});

test("hiányzó ROI-számot megnevez, a megadottat nem", () => {
  const e = eszkozFuttat("roi_szamol", { metrika: "netto_haszon", ora_koltseg_ft: 6000 });
  assert.equal(e.ok, false);
  assert.ok(Array.isArray(e.hianyzik));
  const hianyzik = e.hianyzik as string[];
  assert.ok(hianyzik.includes("atvett_arany"));
  assert.equal(hianyzik.includes("ora_koltseg_ft"), false);
});

test("ismeretlen eszköz hibát ad, kivételt nem", () => {
  const e = eszkozFuttat("nincs_ilyen", {});
  assert.equal(e.ok, false);
  assert.match(String(e.hiba), /Nincs ilyen eszköz/);
});
