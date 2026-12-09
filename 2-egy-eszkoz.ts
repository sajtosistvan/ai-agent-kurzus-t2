// 2. SZINT: egy eszköz, kézzel lefuttatva. Még NINCS ciklus.
//
// Az 1. szinten a modell nem tudott számolni. Itt kap egy eszközt: capex_szamol.
// A modell az eszközt NEM futtatja le. Csak elkéri, hogy mi futtassuk le.
//
// A lépések:
//   1. hívás: elküldjük a kérdést és az eszköz leírását  ->  a modell eszközt kér
//   a mi kódunk lefuttatja a CAPEX kalkulátort
//   2. hívás: visszaküldjük az eredményt                 ->  a modell megírja a választ
//
// Pontosan két hívás van, kézzel leírva. A 3. szinten ebből lesz ciklus, és jön a második eszköz.
//
// Indítás:  pnpm szint2
// Saját kérdéssel:  pnpm szint2 -- "A fejlesztés 5 hónap. Mennyi a CAPEX?"

import Anthropic from "@anthropic-ai/sdk";
import { capexEszkoz, capexEszkozLeiras } from "./kalkulator-eszkozok.ts";

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";
const GONDOLKODAS = { type: "disabled" } as const;

// ============================================================
// A. AZ ESZKÖZ: a leírás itt, a képlet a capex-kalkulator.ts-ben
// ============================================================

const eszkozok: Anthropic.Tool[] = [capexEszkozLeiras];

const rendszerPrompt: string = `ROI-tanácsadó vagy. Az egyszeri költséget csak a capex_szamol eszközzel számold, fejben ne.
Ha a felhasználó nem mondta meg a fejlesztés hónapjainak számát, kérdezz rá, ne találj ki számot.
Magyarul, tömören válaszolj, legfeljebb 6 sorban. Csak olyan számot írj le, amit a felhasználó mondott vagy az eszköz adott.`;

const kerdes: string = process.argv[2] ?? "A fejlesztés 3 hónapig tart. Mennyi az egyszeri költség?";

console.log("\n=== 1. PROMPT ===");
console.log("Kérdés:\n" + kerdes);

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}
const kliens: Anthropic = new Anthropic();

const uzenetek: Anthropic.MessageParam[] = [{ role: "user", content: kerdes }];

// ============================================================
// B. 1. HÍVÁS: a modell eszközt kér
// ============================================================

console.log("\n=== 2. ELSŐ HÍVÁS ===");
const elsoValasz: Anthropic.Message = await kliens.messages.create({
  model: MODELL,
  max_tokens: 1500,
  thinking: GONDOLKODAS,
  system: rendszerPrompt,
  tools: eszkozok,
  messages: uzenetek,
});
console.log("Miért állt meg a modell:", elsoValasz.stop_reason);

uzenetek.push({ role: "assistant", content: elsoValasz.content });

const eszkozKeres = elsoValasz.content.find((blokk) => blokk.type === "tool_use");

if (eszkozKeres === undefined) {
  console.log("A modell nem kért eszközt. Ennyit válaszolt:");
  for (const blokk of elsoValasz.content) {
    if (blokk.type === "text") console.log(blokk.text);
  }
  process.exit(0);
}

// ============================================================
// C. AZ ESZKÖZ LEFUTTATÁSA: ezt mi csináljuk, nem a modell
// ============================================================

console.log("\n=== 3. ESZKÖZ ===");
console.log("A modell ezt kéri:", eszkozKeres.name);
console.log("Ezzel a bemenettel:", eszkozKeres.input);

let eredmeny: string;
let hibas: boolean = false;
try {
  if (eszkozKeres.name !== "capex_szamol") throw new Error("Nincs ilyen eszköz: " + eszkozKeres.name);
  eredmeny = capexEszkoz(eszkozKeres.input);
} catch (hiba) {
  eredmeny = "Hiba: " + (hiba as Error).message;
  hibas = true;
}
console.log(hibas ? "[GUARDRAIL] vagy hiba:" : "Az eszköz eredménye:", eredmeny);

// ============================================================
// D. 2. HÍVÁS: visszaküldjük az eredményt
// ============================================================

uzenetek.push({
  role: "user",
  content: [{ type: "tool_result", tool_use_id: eszkozKeres.id, content: eredmeny, is_error: hibas }],
});

console.log("\n=== 4. MÁSODIK HÍVÁS ===");
const masodikValasz: Anthropic.Message = await kliens.messages.create({
  model: MODELL,
  max_tokens: 1500,
  thinking: GONDOLKODAS,
  system: rendszerPrompt,
  tools: eszkozok,
  messages: uzenetek,
});
console.log("Miért állt meg a modell:", masodikValasz.stop_reason);

console.log("\n=== 5. VÁLASZ ===");
for (const blokk of masodikValasz.content) {
  if (blokk.type === "text") console.log(blokk.text);
}

console.log(`\n--- Összesen ${uzenetek.length + 1} üzenet lett a beszélgetésből, és pontosan 2 modellhívás ---`);
