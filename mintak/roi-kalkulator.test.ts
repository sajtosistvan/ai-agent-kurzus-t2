// A kalkulátor tesztje. Futtatás:  pnpm test
// Azért tudjuk tesztelni, mert determinisztikus: ugyanabból a bemenetből mindig ugyanaz jön ki.

import { test } from "node:test";
import assert from "node:assert/strict";
import { roiSzamol, type RoiBemenet } from "./roi-kalkulator.ts";

// Az alapeset: nincs fejlesztési idő és nincs felfutás, az agent az első naptól teljes hatással dolgozik.
const szamlakezeles: RoiBemenet = {
  metrika: "megterules_ido",
  ora_koltseg_ft: 6000,
  perc_per_tranzakcio: 5,
  tranzakcio_per_ho: 1200,
  atvett_arany: 0.7,
  ai_koltseg_per_ho_ft: 40000,
  egyszeri_koltseg_ft: 2400000,
  fejlesztes_honap: 0,
  felfutas_honap: 0,
};

// Az órai eset: 3 hónap fejlesztés, utána 4 hónap alatt fut fel a hatás (25, 50, 75, 100 százalék).
const oraiEset: RoiBemenet = { ...szamlakezeles, fejlesztes_honap: 3, felfutas_honap: 4 };

test("metrika: megtérülési idő, azonnali teljes hatással 6,3 hónap", () => {
  const e = roiSzamol(szamlakezeles);
  assert.equal(e.ok, true);
  if (!e.ok) return;
  assert.equal(e.metrika, "megterules_ido");
  assert.equal(e.ertek, 6.3);
  assert.equal(e.egyseg, "hónap a projekt indulásától");
});

test("metrika: 12 havi ROI, ugyanazokból a számokból 90%", () => {
  const e = roiSzamol({ ...szamlakezeles, metrika: "roi_12_havi" });
  assert.equal(e.ok, true);
  if (!e.ok) return;
  assert.equal(e.ertek, 90);
  assert.equal(e.egyseg, "%");
});

test("metrika: havi nettó haszon, ugyanazokból a számokból 380 000 Ft", () => {
  const e = roiSzamol({ ...szamlakezeles, metrika: "netto_haszon" });
  assert.equal(e.ok, true);
  if (!e.ok) return;
  assert.equal(e.ertek, 380000);
  assert.equal(e.egyseg, "Ft/hó");
});

test("3 hónap fejlesztéssel a megtérülés 9,3 hónapra, a 12 havi ROI 43%-ra változik", () => {
  const ido = roiSzamol({ ...szamlakezeles, fejlesztes_honap: 3 });
  const roi = roiSzamol({ ...szamlakezeles, fejlesztes_honap: 3, metrika: "roi_12_havi" });
  assert.equal(ido.ok && ido.ertek, 9.3);
  assert.equal(roi.ok && roi.ertek, 43);
});

test("az órai eset: fejlesztéssel és felfutással a 11. hónapban térül meg, a 12 havi ROI 16%", () => {
  const ido = roiSzamol(oraiEset);
  const roi = roiSzamol({ ...oraiEset, metrika: "roi_12_havi" });
  assert.equal(ido.ok && ido.ertek, 11);
  assert.equal(roi.ok && roi.ertek, 16);
});

test("a havi nettó haszon teljes hatásnál értendő, a felfutás nem változtat rajta", () => {
  const e = roiSzamol({ ...oraiEset, metrika: "netto_haszon" });
  assert.equal(e.ok && e.ertek, 380000);
});

test("ismeretlen metrikát visszautasít", () => {
  const e = roiSzamol({ ...szamlakezeles, metrika: "hangulat" as never });
  assert.equal(e.ok, false);
});

test("ugyanarra a bemenetre mindig ugyanazt adja", () => {
  assert.deepEqual(roiSzamol(oraiEset), roiSzamol(oraiEset));
});

test("hiányzó számnál nem találgat, hanem megnevezi, mi hiányzik", () => {
  const e = roiSzamol({ ...szamlakezeles, atvett_arany: null, ora_koltseg_ft: null, felfutas_honap: null });
  assert.equal(e.ok, false);
  if (e.ok) return;
  assert.deepEqual(e.hianyzik, ["ora_koltseg_ft", "atvett_arany", "felfutas_honap"]);
});

test("értelmetlen számot visszautasít", () => {
  const e = roiSzamol({ ...szamlakezeles, atvett_arany: 70 });
  assert.equal(e.ok, false);
  if (e.ok) return;
  assert.match(e.hiba, /atvett_arany/);
  assert.equal(roiSzamol({ ...szamlakezeles, fejlesztes_honap: -1 }).ok, false);
});

test("ha az AI többe kerül, mint amit megtakarít, nincs megtérülési idő", () => {
  const e = roiSzamol({ ...szamlakezeles, ai_koltseg_per_ho_ft: 500000 });
  assert.equal(e.ok, true);
  if (!e.ok) return;
  assert.equal(e.ertek, null);
});
