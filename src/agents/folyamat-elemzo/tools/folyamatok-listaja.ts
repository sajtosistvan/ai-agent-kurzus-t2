import { tool } from "ai";
import { z } from "zod";
import { db } from "../../../db/kapcsolat.ts";

// QUERY BUILDER: a modell csak paramétereket ad, a lekérdezést a mi kódunk állítja össze.
export const folyamatok_listaja = tool({
  description: "Folyamatok listája összesített havi költséggel. Szűrhető területre, rendezhető.",
  inputSchema: z.object({
    terulet: z.enum(["könyvelés", "bér", "adó", "ügyfélkapcsolat"]).nullable().describe("Szűrés területre, vagy null."),
    rendezes: z.enum(["havi_koltseg_ft", "havi_darab", "automatizalhato_arany"]).describe("Csökkenő sorrend."),
    darab: z.number().int().min(1).max(20).describe("Legfeljebb ennyi sor."),
  }),
  execute: async ({ terulet, rendezes, darab }) => {
    let lekerdezes = db().selectFrom("folyamat_osszesito").selectAll().orderBy(rendezes, "desc").limit(darab);
    if (terulet) lekerdezes = lekerdezes.where("terulet", "=", terulet);
    return { rendezes, folyamatok: await lekerdezes.execute() };
  },
});
