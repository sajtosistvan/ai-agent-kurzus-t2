// Dokumentáció: https://ai-sdk.dev/docs/agents/subagents

import { isStepCount, ToolLoopAgent } from "ai";
import { modell } from "../kozos/modell.ts";
import { naplozas } from "../kozos/naplo.ts";
import { PROMPT } from "./prompt.ts";
import { folyamat_reszletei } from "./tools/folyamat-reszletei.ts";
import { folyamatok_listaja } from "./tools/folyamatok-listaja.ts";
import { sql_lekerdezes } from "./tools/sql-lekerdezes.ts";

// Szakértő: a felmérés adataiból válaszol. Két kész lekérdezése van, és szükség esetén SQL-t ír.
export const folyamatElemzo = new ToolLoopAgent({
  model: modell,
  instructions: PROMPT,
  tools: { folyamatok_listaja, folyamat_reszletei, sql_lekerdezes },
  stopWhen: isStepCount(6),
  ...naplozas("folyamat-elemzo"),
});
