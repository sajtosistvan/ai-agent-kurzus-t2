import { tool } from "ai";
import { z } from "zod";
import { db } from "../../../db/kapcsolat.ts";

export const korabbi_szamitasok = tool({
  description: "A korábban elmentett ROI-számítások, a legfrissebb elöl.",
  inputSchema: z.object({
    folyamat: z.string().nullable().describe("Szűrés a folyamat nevére, vagy null."),
    darab: z.number().int().min(1).max(10),
  }),
  execute: async ({ folyamat, darab }) => {
    let lekerdezes = db().selectFrom("roi_szamitasok").selectAll().orderBy("letrehozva", "desc").limit(darab);
    if (folyamat) lekerdezes = lekerdezes.where("folyamat", "ilike", `%${folyamat}%`);
    const sorok = await lekerdezes.execute();
    return {
      szamitasok: sorok.map((s) => ({
        id: s.id,
        folyamat: s.folyamat,
        letrehozva: s.letrehozva.toISOString(),
        capex_ft: s.eredmeny.capex_ft,
        megterules_honap: s.eredmeny.megterules_honap,
        roi_12_havi_szazalek: s.eredmeny.roi_12_havi_szazalek,
      })),
    };
  },
});
