// Dokumentáció: https://ai-sdk.dev/docs/agents/overview

import { isStepCount, ToolLoopAgent, type InferAgentUIMessage } from "ai";
import type { Meresek } from "../kozos/delegalas.ts";
import { modell } from "../kozos/modell.ts";
import { naplozas } from "../kozos/naplo.ts";
import { PROMPT } from "./prompt.ts";
import { feltetelek_jovahagyasa } from "./tools/feltetelek-jovahagyasa.ts";
import { folyamat_elemzo } from "./tools/folyamat-elemzo.ts";
import { riport_kuldese, riportJovahagyasiSzabaly } from "./tools/riport-kuldese.ts";
import { roi_szamolo } from "./tools/roi-szamolo.ts";

// Az egyetlen agent, aki a felhasználóval beszél. Adathoz és számoláshoz nincs eszköze, azt delegálja.
// A riport küldése az övé, mert alagent eszköze nem kérhet jóváhagyást.
export const orchestrator = new ToolLoopAgent({
  model: modell,
  instructions: PROMPT,
  tools: { folyamat_elemzo, feltetelek_jovahagyasa, roi_szamolo, riport_kuldese },
  toolApproval: { riport_kuldese: riportJovahagyasiSzabaly },
  // Aláírjuk a jóváhagyáskérést, így a böngészőből nem lehet hamis jóváhagyást küldeni.
  experimental_toolApprovalSecret: process.env.JOVAHAGYAS_TITOK || undefined,
  stopWhen: isStepCount(8),
  ...naplozas("orchestrator"),
});

// A felület ebből a típusból tudja, milyen eszközök és eredmények jöhetnek.
export type ChatUzenet = InferAgentUIMessage<typeof orchestrator, Meresek>;
