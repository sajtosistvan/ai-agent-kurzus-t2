import {
  readUIMessageStream,
  toUIMessageStream,
  type InferUITools,
  type ToolLoopAgent,
  type ToolSet,
  type UIDataTypes,
  type UIMessage,
} from "ai";

// Egy szakértő futtatása az orchestrator eszközeként.
//
// A szakértő külön kontextusban dolgozik: csak a feladatot kapja meg, a beszélgetést nem.
// Minden yield a szakértő eddigi teljes üzenete, ezért a böngésző élőben látja, melyik eszközt hívja.

export type Meresek = { agent?: string; ms?: number; tokenek?: number };

// A szakértő üzenete a saját eszközeinek típusaival: ebből dolgozik a felület.
export type SzakertoUzenet<TOOLS extends ToolSet> = UIMessage<Meresek, UIDataTypes, InferUITools<TOOLS>>;

export async function* delegalas<TOOLS extends ToolSet, OPCIOK = never>(
  nev: string,
  agent: ToolLoopAgent<OPCIOK, TOOLS>,
  feladat: string,
  abortSignal: AbortSignal | undefined,
  opciok?: OPCIOK, // amit a kód ad át a szakértőnek, a modell megkerülésével
): AsyncGenerator<SzakertoUzenet<TOOLS>> {
  const kezdet = Date.now();
  const futas = await agent.stream({ prompt: feladat, abortSignal, options: opciok } as Parameters<typeof agent.stream>[0]);

  const uzenetek = readUIMessageStream({
    terminateOnError: true,
    stream: toUIMessageStream({
      stream: futas.stream,
      sendReasoning: false,
      onError: (hiba) => (hiba instanceof Error ? hiba.message : String(hiba)),
      messageMetadata: ({ part }) =>
        part.type === "finish"
          ? { agent: nev, ms: Date.now() - kezdet, tokenek: part.totalUsage.totalTokens }
          : undefined,
    }),
  });
  for await (const uzenet of uzenetek) yield uzenet as SzakertoUzenet<TOOLS>;
}

// Az orchestrator modellje csak a szakértő záró összefoglalóját látja, a részleteket nem.
export function osszefoglalo(uzenet: UIMessage): { type: "text"; value: string } {
  const utolso = uzenet.parts.findLast((p) => p.type === "text");
  return { type: "text", value: utolso?.text ?? "A szakértő nem adott összefoglalót." };
}
