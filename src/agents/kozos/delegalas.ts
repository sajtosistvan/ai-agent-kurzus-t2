// Dokumentáció: https://ai-sdk.dev/docs/agents/subagents

import {
  readUIMessageStream,
  toUIMessageStream,
  type InferUITools,
  type ToolLoopAgent,
  type ToolSet,
  type UIDataTypes,
  type UIMessage,
} from "ai";

// DELEGÁLÁS: az orchestrator egy eszközhívással elindít egy szakértő agentet.
//
//   orchestrator ── feladat ──► szakértő agent ── minden lépés, élőben ──► böngésző
//        ▲                             │
//        └──── csak az összefoglaló ◄──┘
//
// delegalas()     a felső út: futtatja a szakértőt, és továbbadja a lépéseit
// osszefoglalo()  az alsó út: kiveszi, amit az orchestrator modellje lát belőle

// Mennyi ideig és hány tokenért dolgozott az agent. A debug panel mutatja.
export type Meresek = { agent?: string; ms?: number; tokenek?: number };

// A szakértő üzenete, a saját eszközeinek típusaival. Ebből tudja a felület, milyen részek jöhetnek.
export type SzakertoUzenet<TOOLS extends ToolSet> = UIMessage<Meresek, UIDataTypes, InferUITools<TOOLS>>;

// async function*: nem egyszer ad vissza eredményt, hanem menet közben többször (yield).
export async function* delegalas<TOOLS extends ToolSet, OPCIOK = never>(
  nev: string,
  agent: ToolLoopAgent<OPCIOK, TOOLS>,
  feladat: string,
  abortSignal: AbortSignal | undefined, // ha a felhasználó leállítja a választ, a szakértő is megáll
  opciok?: OPCIOK, // amit a kód ad át a szakértőnek, a modell megkerülésével
): AsyncGenerator<SzakertoUzenet<TOOLS>> {
  const kezdet = Date.now();

  // 1. INDÍTÁS: a szakértő csak a feladatot kapja meg, a beszélgetést nem.
  const hivas = { prompt: feladat, abortSignal, options: opciok } as Parameters<typeof agent.stream>[0];
  const futas = await agent.stream(hivas);

  // 2. FORDÍTÁS: a modell eseményeiből a felület eseményei lesznek. A végére odaírjuk a mérést.
  const esemenyek = toUIMessageStream({
    stream: futas.stream,
    sendReasoning: false,
    onError: (hiba) => (hiba instanceof Error ? hiba.message : String(hiba)),
    messageMetadata: ({ part }) =>
      part.type === "finish" ? { agent: nev, ms: Date.now() - kezdet, tokenek: part.totalUsage.totalTokens } : undefined,
  });

  // 3. ÖSSZERAKÁS: az apró eseményekből mindig a teljes, eddigi üzenet áll össze.
  //    Minden yield lecseréli az előzőt a böngészőben, ezért látszik élőben, hol tart a szakértő.
  for await (const uzenet of readUIMessageStream({ stream: esemenyek, terminateOnError: true })) {
    yield uzenet as SzakertoUzenet<TOOLS>;
  }
}

// Az orchestrator modellje csak a szakértő utolsó szövegét kapja meg. Így a kontextusa rövid marad.
export function osszefoglalo(uzenet: UIMessage): { type: "text"; value: string } {
  const utolsoSzoveg = uzenet.parts.findLast((resz) => resz.type === "text");
  return { type: "text", value: utolsoSzoveg?.text ?? "A szakértő nem adott összefoglalót." };
}
