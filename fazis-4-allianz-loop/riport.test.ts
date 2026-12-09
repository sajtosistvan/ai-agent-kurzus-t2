import { test } from "node:test";
import assert from "node:assert/strict";
import { kellRiport, riportCsomag, type EszkozEsemeny } from "./riport.ts";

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
