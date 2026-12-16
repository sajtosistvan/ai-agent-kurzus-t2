import { tool } from "ai";
import { z } from "zod";
import { db } from "../../../db/kapcsolat.ts";
import { feltetelekSema, roiSzamitas } from "../../../kalkulator/roi.ts";

// A modellnek itt nincs mit kitöltenie: a jóváhagyott feltevéseket a kód adja át a contextben.
// Így a modell sem elírni, sem módosítani nem tudja őket, és jóváhagyás nélkül nincs mivel számolni.
export const roi_szamitas = tool({
  description: "Kiszámolja a megtérülést a jóváhagyott feltevésekből, és elmenti. Bemenete nincs.",
  inputSchema: z.object({}),
  contextSchema: z.object({ feltetelek: feltetelekSema.nullable() }),
  execute: async (_bemenet, { context: { feltetelek } }) => {
    if (!feltetelek) throw new Error("GUARDRAIL: nincs jóváhagyott feltevés, ezért nem számoltam.");
    const eredmeny = roiSzamitas(feltetelek);
    const { id } = await db()
      .insertInto("roi_szamitasok")
      .values({ folyamat: feltetelek.folyamat, feltetelek: JSON.stringify(feltetelek), eredmeny: JSON.stringify(eredmeny) })
      .returning("id")
      .executeTakeFirstOrThrow();
    return { id, feltetelek, eredmeny };
  },
  // A grafikon adatsora csak a felületnek kell, a modellnek nem küldjük el.
  toModelOutput: ({ output: { id, eredmeny } }) => {
    const { halmozott: _, ...lenyeg } = eredmeny;
    return { type: "json", value: { id, ...lenyeg } };
  },
});
