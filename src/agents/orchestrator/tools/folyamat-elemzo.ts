import { tool } from "ai";
import { z } from "zod";
import { folyamatElemzo } from "../../folyamat-elemzo/agent.ts";
import { delegalas, osszefoglalo } from "../../kozos/delegalas.ts";

// DELEGÁLÁS: az eszköz mögött egy másik agent dolgozik, saját prompttal, eszközökkel és loopal.
export const folyamat_elemzo = tool({
  description: "Feladat kiadása a folyamatelemző szakértőnek, aki a folyamatfelmérés adataiból válaszol.",
  inputSchema: z.object({ feladat: z.string().describe("A teljes feladat, minden szükséges adattal. A szakértő a beszélgetést nem látja.") }),
  execute: async function* ({ feladat }, { abortSignal }) {
    yield* delegalas("folyamat-elemzo", folyamatElemzo, feladat, abortSignal);
  },
  toModelOutput: ({ output }) => osszefoglalo(output),
});
