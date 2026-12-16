// Dokumentáció: https://ai-sdk.dev/docs/agents/subagents

import { isStepCount, ToolLoopAgent } from "ai";
import { z } from "zod";
import { feltetelekSema } from "../../kalkulator/roi.ts";
import { modell } from "../kozos/modell.ts";
import { naplozas } from "../kozos/naplo.ts";
import { PROMPT } from "./prompt.ts";
import { korabbi_szamitasok } from "./tools/korabbi-szamitasok.ts";
import { roi_szamitas } from "./tools/roi-szamitas.ts";

// Szakértő: jóváhagyott feltevésekből számol, és menti az eredményt.
// Híváskor kapja meg a feltevéseket. Ha nincs jóváhagyás, a számoló eszközt nem is látja.
export const roiSzamolo = new ToolLoopAgent({
  model: modell,
  instructions: PROMPT,
  tools: { roi_szamitas, korabbi_szamitasok },
  toolsContext: { roi_szamitas: { feltetelek: null } },
  callOptionsSchema: z.object({ feltetelek: feltetelekSema.nullable() }),
  prepareCall: ({ options, ...beallitasok }) => ({
    ...beallitasok,
    toolsContext: { roi_szamitas: { feltetelek: options.feltetelek } },
    activeTools: options.feltetelek ? ["roi_szamitas", "korabbi_szamitasok"] : ["korabbi_szamitasok"],
  }),
  stopWhen: isStepCount(6),
  ...naplozas("roi-szamolo"),
});
