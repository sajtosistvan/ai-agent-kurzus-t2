import { tool } from "ai";
import { z } from "zod";
import { delegalas, osszefoglalo } from "../../kozos/delegalas.ts";
import { roiSzamolo } from "../../roi-szamolo/agent.ts";
import { jovahagyottFeltetelek } from "../jovahagyas.ts";

// DELEGÁLÁS feltétellel: új számítás csak jóváhagyott űrlap után indul.
// A feltevéseket a kód veszi ki a beszélgetésből, és a kód adja tovább a számoló eszköznek.
export const roi_szamolo = tool({
  description: "Feladat kiadása a ROI-számoló szakértőnek. Új számításhoz előbb jóváhagyott feltevések kellenek.",
  inputSchema: z.object({
    muvelet: z.enum(["uj_szamitas", "korabbi_szamitasok"]),
    feladat: z.string().describe("Mit kér a felhasználó, egy-két mondatban."),
  }),
  execute: async function* ({ muvelet, feladat }, { abortSignal, messages }) {
    const feltetelek = muvelet === "uj_szamitas" ? jovahagyottFeltetelek(messages) : null;
    if (muvelet === "uj_szamitas" && !feltetelek) {
      throw new Error("GUARDRAIL: nincs jóváhagyott feltevés. Előbb hívd meg a feltetelek_jovahagyasa eszközt.");
    }
    yield* delegalas("roi-szamolo", roiSzamolo, feladat, abortSignal, { feltetelek });
  },
  toModelOutput: ({ output }) => osszefoglalo(output),
});
