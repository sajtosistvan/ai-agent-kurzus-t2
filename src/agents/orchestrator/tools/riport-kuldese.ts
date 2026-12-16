import { tool } from "ai";
import { z } from "zod";
import { riportKuldes } from "../../../riport/kuldes.ts";
import { levelSzoveg, riportTorzs } from "../../../riport/riport.ts";

// HUMAN IN THE LOOP: ennek van execute függvénye, de a szerver csak emberi jóváhagyás után futtatja le.
// Az AI SDK a hívásnál megáll (approval-requested), a böngésző megmutatja a levelet, és a döntéssel folytatódik.
const bemenet = z.object({
  szamitas_id: z.number().int().describe("Az elmentett ROI-számítás azonosítója."),
  cimzett: z.email().describe("A címzett, ahogy a felhasználó megadta."),
  targy: z.string().min(3).max(120),
  kisero: z.string().max(600).describe("Rövid kísérőszöveg, megszólítással, számok nélkül. A rendszer közvetlenül alá írja a riportot, ezért mellékletre vagy csatolmányra ne hivatkozz, mert nincs."),
});

export const riport_kuldese = tool({
  description: "Riportot küld emailben egy elmentett ROI-számításról. Küldés előtt a felhasználó látja a levelet, és ő hagyja jóvá.",
  inputSchema: bemenet,
  execute: async ({ szamitas_id, cimzett, targy, kisero }, { toolCallId }) => {
    const torzs = await riportTorzs(szamitas_id);
    if (!torzs) throw new Error(`Nincs ilyen számítás: ${szamitas_id}`);
    return riportKuldes({ hivasId: toolCallId, szamitasId: szamitas_id, cimzett, targy, szoveg: levelSzoveg(kisero, torzs) });
  },
});

// A szabály dönt arról, mihez kell ember. Ami eleve hibás, azt emberhez sem visszük.
export async function riportJovahagyasiSzabaly({ szamitas_id }: z.infer<typeof bemenet>) {
  if (process.env.NODE_ENV === "production" && !process.env.JOVAHAGYAS_TITOK) {
    return { type: "denied" as const, reason: "Nincs beállítva a JOVAHAGYAS_TITOK, ezért riport nem küldhető." };
  }
  if (!(await riportTorzs(szamitas_id))) {
    return { type: "denied" as const, reason: `Nincs ${szamitas_id} azonosítójú számítás.` };
  }
  return "user-approval" as const;
}
