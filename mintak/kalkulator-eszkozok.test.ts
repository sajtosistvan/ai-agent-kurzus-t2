import { test } from "node:test";
import assert from "node:assert/strict";
import { capexEszkoz, riportFigyelmeztetes, riportSzoveg, roiEszkoz } from "./kalkulator-eszkozok.ts";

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

test("3 hónap fejlesztés 2 400 000 Ft, a gyökér kalkulátorból", () => {
  const szoveg: string = capexEszkoz({ fejlesztes_honap: 3 });
  const adat = JSON.parse(szoveg) as { ok: boolean; capex_ft: number };
  assert.equal(adat.ok, true);
  assert.equal(adat.capex_ft, 2_400_000);
});

test("a guardrail 24 hónap felett még a kalkulátor előtt megáll", () => {
  assert.throws(() => capexEszkoz({ fejlesztes_honap: 40 }), /GUARDRAIL/);
  assert.throws(() => roiEszkoz({ ...oraiEset, atvett_arany: 70 }), /GUARDRAIL/);
});

test("az órai ROI eset 11 hónap", () => {
  const adat = JSON.parse(roiEszkoz(oraiEset)) as { ok: boolean; ertek: number };
  assert.equal(adat.ok, true);
  assert.equal(adat.ertek, 11);
});

test("hiányzó számnál a kalkulátor hibája jön vissza", () => {
  assert.throws(() => roiEszkoz({ metrika: "netto_haszon", ora_koltseg_ft: 6000 }), /Hiányzó adat/);
});

test("a riport szövege csak a text blokk, az üres thinking nem az", () => {
  const szoveg = riportSzoveg([
    { type: "thinking", text: "" },
    { type: "text", text: "  Megéri.  " },
    { type: "text", text: "   " },
  ]);
  assert.equal(szoveg, "Megéri.");
  assert.equal(riportSzoveg([{ type: "thinking" }]), "");
});

test("üres vagy levágott riportra figyelmeztetés jár, kész szövegre nem", () => {
  const ures = riportFigyelmeztetes({ stopReason: "max_tokens", szoveg: "" });
  const levagva = riportFigyelmeztetes({ stopReason: "max_tokens", szoveg: "Megéri." });
  const nincsSzoveg = riportFigyelmeztetes({ stopReason: "end_turn", szoveg: "  " });
  const kesz = riportFigyelmeztetes({ stopReason: "end_turn", szoveg: "Megéri." });
  assert.match(ures ?? "", /\[GUARDRAIL\].*max_tokens/);
  assert.match(levagva ?? "", /\[GUARDRAIL\].*hiányos/);
  assert.match(nincsSzoveg ?? "", /\[GUARDRAIL\].*nem adott szöveget/);
  assert.equal(kesz, null);
});
