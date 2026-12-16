import { describe, expect, test } from "vitest";
import { roiSzamitas, type Feltetelek } from "./roi.ts";

const szamlarogzites: Feltetelek = {
  folyamat: "Bejövő számlák rögzítése",
  havi_darab: 1200,
  perc: 5,
  ora_koltseg_ft: 6000,
  automatizalhato_arany: 0.7,
  fejlesztes_honap: 3,
  fejlesztes_havi_ft: 800_000,
  felfutas_honap: 4,
  uzemeltetes_havi_ft: 40_000,
};

describe("roiSzamitas", () => {
  test("a BRS 2. elfogadási esete", () => {
    const e = roiSzamitas(szamlarogzites);
    expect(e.capex_ft).toBe(2_400_000);
    expect(e.havi_netto_haszon_ft).toBe(380_000);
    expect(e.megterules_honap).toBe(11);
    expect(e.roi_12_havi_szazalek).toBe(16);
  });

  test("a fejlesztés alatt nincs haszon, utána fokozatosan fut fel", () => {
    const { halmozott } = roiSzamitas(szamlarogzites);
    expect(halmozott[3]!.ft).toBe(-2_400_000);
    expect(halmozott[4]!.ft).toBe(-2_335_000); // 25% hatás: 105 000 − 40 000
  });

  test("ha az üzemeltetés többe kerül a megtakarításnál, nincs megtérülés", () => {
    expect(roiSzamitas({ ...szamlarogzites, uzemeltetes_havi_ft: 500_000 }).megterules_honap).toBeNull();
  });

  test("a korlátokon kívüli feltevést elutasítja", () => {
    expect(() => roiSzamitas({ ...szamlarogzites, fejlesztes_honap: 30 })).toThrow(/legfeljebb 24 hónap/);
    expect(() => roiSzamitas({ ...szamlarogzites, automatizalhato_arany: 70 })).toThrow();
  });
});
