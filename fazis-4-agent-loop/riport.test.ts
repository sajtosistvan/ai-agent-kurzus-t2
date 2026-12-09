import { test } from "node:test";
import assert from "node:assert/strict";
import { kellRiport, riportCsomag, riportFigyelmeztetes, riportSzoveg, type EszkozEsemeny } from "./riport.ts";

const capexHiba: EszkozEsemeny = {
  nev: "capex_szamol",
  bemenet: { fejlesztes_honap: null },
  eredmeny: { ok: false, hiba: "Hiányzó adat: fejlesztes_honap" },
};

const roiSiker: EszkozEsemeny = {
  nev: "roi_szamol",
  bemenet: { metrika: "megterules_ido" },
  eredmeny: { ok: true, ertek: 11, egyseg: "hónap a projekt indulásától" },
};

const roiHiba: EszkozEsemeny = {
  nev: "roi_szamol",
  bemenet: { metrika: "megterules_ido" },
  eredmeny: { ok: false, hiba: "Hiányzó adat: atvett_arany", hianyzik: ["atvett_arany"] },
};

test("riportot csak sikeres roi_szamol után kérünk", () => {
  assert.equal(kellRiport([]), false);
  assert.equal(kellRiport([capexHiba]), false);
  assert.equal(kellRiport([roiHiba]), false);
  assert.equal(kellRiport([capexHiba, roiSiker]), true);
});

test("a riportcsomag a nyers eseményeket viszi tovább, új szám nélkül", () => {
  const csomag = riportCsomag("Megéri?", [roiSiker, roiHiba]);
  assert.deepEqual(csomag, {
    kerdes: "Megéri?",
    szamitasok: [
      { eszkoz: "roi_szamol", bemenet: roiSiker.bemenet, eredmeny: roiSiker.eredmeny },
      { eszkoz: "roi_szamol", bemenet: roiHiba.bemenet, eredmeny: roiHiba.eredmeny },
    ],
  });
  assert.equal(JSON.stringify(csomag).includes("380000"), false);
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
