// Debug napló a terminálba: melyik agent mit hívott, mivel, mennyi idő alatt és hány tokenért.
// Kikapcsolás: DEBUG_NAPLO=0

export type NaploEsemeny =
  | { tipus: "eszkoz"; agent: string; eszkoz: string; bemenet: unknown; kimenet?: unknown; ms: number; hiba?: string }
  | { tipus: "lepes"; agent: string; lepes: number; tokenBe: number; tokenKi: number; ok: string };

type Figyelo = (esemeny: NaploEsemeny) => void;
const figyelok = new Set<Figyelo>();

// Az eval is ezen keresztül látja, mi történt egy futásban.
export function naploFigyeles(figyelo: Figyelo): () => void {
  figyelok.add(figyelo);
  return () => figyelok.delete(figyelo);
}

const SZIN: Record<string, number> = { orchestrator: 35, "folyamat-elemzo": 36, "roi-szamolo": 33 };
const rovid = (ertek: unknown) => {
  const szoveg = JSON.stringify(ertek) ?? "";
  return szoveg.length > 300 ? `${szoveg.slice(0, 300)}…` : szoveg;
};

function kiir(e: NaploEsemeny): void {
  for (const figyelo of figyelok) figyelo(e);
  if (process.env.DEBUG_NAPLO === "0") return;
  const nev = `\x1b[${SZIN[e.agent] ?? 37}m[${e.agent}]\x1b[0m`;
  if (e.tipus === "eszkoz") {
    console.log(`${nev} ${e.hiba ? "✗" : "✓"} ${e.eszkoz} ${e.ms} ms  ${rovid(e.bemenet)}${e.hiba ? `\n    hiba: ${e.hiba}` : ""}`);
  } else {
    console.log(`${nev} ${e.lepes}. lépés kész (${e.ok}), token: ${e.tokenBe} be, ${e.tokenKi} ki`);
  }
}

// Az AI SDK életciklus-eseményeire kötjük rá, minden agentnél ugyanígy.
export function naplozas(agent: string) {
  return {
    onToolExecutionEnd(e: {
      toolCall: { toolName: string; input: unknown };
      toolExecutionMs: number;
      toolOutput: { type: string; output?: unknown; error?: unknown };
    }) {
      const hiba = e.toolOutput.type === "tool-error" ? String(e.toolOutput.error) : undefined;
      kiir({ tipus: "eszkoz", agent, eszkoz: e.toolCall.toolName, bemenet: e.toolCall.input, kimenet: e.toolOutput.output, ms: Math.round(e.toolExecutionMs), hiba });
    },
    onStepEnd(e: { stepNumber: number; finishReason: string; usage: { inputTokens?: number; outputTokens?: number } }) {
      kiir({
        tipus: "lepes",
        agent,
        lepes: e.stepNumber + 1,
        tokenBe: e.usage.inputTokens ?? 0,
        tokenKi: e.usage.outputTokens ?? 0,
        ok: e.finishReason,
      });
    },
  };
}
