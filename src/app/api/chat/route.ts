import { createAgentUIStreamResponse } from "ai";
import { orchestrator } from "../../../agents/orchestrator/agent.ts";
import { MODELL } from "../../../agents/kozos/modell.ts";

export const maxDuration = 120;
const MAX_UZENET = 60;

export async function POST(keres: Request) {
  const { messages } = await keres.json();
  // A beszélgetést a böngésző küldi, ezért korlátozzuk: minden üzenet API-költség.
  if (!Array.isArray(messages) || messages.length > MAX_UZENET || messages.some((m) => m?.role === "system")) {
    return new Response(`Érvénytelen vagy túl hosszú beszélgetés (legfeljebb ${MAX_UZENET} üzenet). Kezdj újat.`, { status: 400 });
  }
  const kezdet = Date.now();
  console.log(`\n[chat] kérés: ${messages.length} üzenet, modell: ${MODELL}`);

  return createAgentUIStreamResponse({
    agent: orchestrator,
    uiMessages: messages,
    abortSignal: keres.signal,
    // Ez jelenik meg a böngésző debug paneljén az üzenet mellett.
    messageMetadata: ({ part }) =>
      part.type === "finish"
        ? { agent: "orchestrator", ms: Date.now() - kezdet, tokenek: part.totalUsage.totalTokens }
        : undefined,
    onError: (hiba) => {
      console.error("[chat] hiba:", hiba);
      return hiba instanceof Error ? hiba.message : String(hiba);
    },
  });
}
