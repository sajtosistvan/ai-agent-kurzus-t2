// ROI-AGENT A VERCEL AI SDK-VAL: ugyanaz az agent, mint a kézzel írt szinteken, keretrendszerrel.
//
// Három kézi szintnek felel meg egyszerre, tedd melléjük, és vesd össze sorról sorra:
//   3-agent-loop.ts    a ciklus két eszközzel      itt: stopWhen
//   4-beszelgetes.ts   több kör, memóriával        itt: az uzenetek lista
//   6-streaming.ts     darabonként érkező válasz   itt: streamText és a stream
//
// Olvasd felülről lefelé. Indítás:  pnpm ai-sdk   Kilépés: üres sor vagy "vége".

import { anthropic } from "@ai-sdk/anthropic";
import { isStepCount, streamText, type ModelMessage } from "ai";
import { beker, kilepes, zar } from "../terminal.ts";
import { eszkozok } from "./eszkozok.ts";

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";
const MAX_LEPES: number = 8;

// Ugyanaz a szöveg, mint a 3-agent-loop.ts-ben.
const rendszerPrompt: string = `ROI-tanácsadó vagy. Fejben ne számolj.
Először a capex_szamol eszköz adja az egyszeri költséget a fejlesztés hónapjaiból.
Utána a roi_szamol eszköz számol, az egyszeri_koltseg_ft mezőbe a capex_ft értéket írd.
A kérdéshez a megterules_ido mutató kell, hacsak a felhasználó mást nem kér.
Ha egy szám hiányzik, ne találd ki: egy mondatban kérdezz rá, és ne hívj eszközt.
Ha egy eszköz hibát ad, ne ismételd ugyanazzal a bemenettel. Mondd meg, mi a baj.
Magyarul, tömören válaszolj, legfeljebb 8 sorban. Csak olyan számot írj le, amit a felhasználó mondott vagy egy eszköz adott.`;

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}

// MEMÓRIA: a lista a cikluson kívül él, ezért a modell a korábbi köröket is látja (4-beszelgetes.ts).
const uzenetek: ModelMessage[] = [];

console.log('Írd le a folyamatot a számaival. Kilépés: üres sor vagy "vége".');

while (true) {
  const kerdes: string = await beker("\nTE: ");
  if (kilepes(kerdes)) break;
  uzenetek.push({ role: "user", content: kerdes });

  // a kézi változatban ez a for ciklus volt MAX_KOR-ral (3-agent-loop.ts): a keret hívja a modellt,
  // lefuttatja a kért eszközt, és visszaküldi az eredményt, amíg a modell nem végez.
  const valasz = streamText({
    model: anthropic(MODELL), // a kulcsot az ANTHROPIC_API_KEY környezeti változóból veszi
    instructions: rendszerPrompt,
    messages: uzenetek,
    tools: eszkozok,
    stopWhen: isStepCount(MAX_LEPES),
    onError: () => {}, // a hibát lent, a stream "error" részénél írjuk ki, a keret ne írja ki még egyszer
  });

  process.stdout.write("AGENT: ");
  // a kézi változatban a nyers eseményekből mi válogattuk ki a szöveget és az eszközhívást (6-streaming.ts)
  for await (const resz of valasz.stream) {
    if (resz.type === "text-delta") process.stdout.write(resz.text);
    if (resz.type === "tool-call") console.log(`\n[ESZKÖZ] hívás: ${resz.toolName}`, resz.input);
    if (resz.type === "tool-result") console.log("[ESZKÖZ] eredmény:", resz.output);
    // csak a séma guardrailje jön ide (a kézi változatban throw és is_error): visszamegy a modellnek, javíthat
    if (resz.type === "tool-error") console.log("[ESZKÖZ] hiba:", String(resz.error));
    if (resz.type === "error") console.log("\n[HIBA]", String(resz.error));
  }
  console.log();

  try {
    // a kézi változatban minden assistant és tool_result üzenetet mi fűztünk a listához
    uzenetek.push(...(await valasz.responseMessages));
    // ha az utolsó lépés is eszközt kért, a modell nem végzett: a stopWhen állította meg
    if ((await valasz.finishReason) === "tool-calls") console.log(`[GUARDRAIL] Az agent ${MAX_LEPES} lépés után leállt.`);
  } catch {
    // API-hibánál nincs válasz: a kérdést kivesszük a listából, és a beszélgetés folytatható
    uzenetek.pop();
    console.log("A kör nem sikerült, a kérdés nem került a beszélgetésbe. Próbáld újra.");
  }
}

zar();
