import { afterAll, describe, expect, test, vi } from "vitest";
import { db, kapcsolatokLezarasa } from "../db/kapcsolat.ts";
import { roiSzamitas, type Feltetelek } from "../kalkulator/roi.ts";
import { riportKuldes } from "./kuldes.ts";
import { riportTorzs } from "./riport.ts";

const feltetelek: Feltetelek = {
  folyamat: "Teszt folyamat",
  havi_darab: 1200,
  perc: 5,
  ora_koltseg_ft: 6000,
  automatizalhato_arany: 0.7,
  fejlesztes_honap: 3,
  fejlesztes_havi_ft: 800_000,
  felfutas_honap: 4,
  uzemeltetes_havi_ft: 40_000,
};

describe.skipIf(!process.env.DATABASE_URL)("riport küldése", async () => {
  vi.stubEnv("SMTP_URL", ""); // a teszt nem küld levelet
  const { id } = process.env.DATABASE_URL
    ? await db()
        .insertInto("roi_szamitasok")
        .values({ folyamat: feltetelek.folyamat, feltetelek: JSON.stringify(feltetelek), eredmeny: JSON.stringify(roiSzamitas(feltetelek)) })
        .returning("id")
        .executeTakeFirstOrThrow()
    : { id: 0 };

  afterAll(async () => {
    await db().deleteFrom("kikuldott_riportok").where("szamitas_id", "=", id).execute();
    await db().deleteFrom("roi_szamitasok").where("id", "=", id).execute();
    await kapcsolatokLezarasa();
  });

  test("a riport számai az elmentett számításból jönnek", async () => {
    const torzs = await riportTorzs(id);
    expect(torzs).toContain("a 11. hónapban");
    expect(torzs).toContain("12 havi ROI: 16%");
    expect(await riportTorzs(-1)).toBeNull();
  });

  test("egy jóváhagyott hívás csak egyszer küldhet", async () => {
    const level = { hivasId: `teszt-${id}`, szamitasId: id, cimzett: "teszt@koris.example", targy: "Teszt", szoveg: "Teszt" };
    expect((await riportKuldes(level)).allapot).toBe("csak mentve");
    await expect(riportKuldes(level)).rejects.toThrow(/GUARDRAIL/);
  });
});
