//
// >>> BELSŐ MONOLÓG VÁLTOZAT <<<  Ez a 2-egy-eszkoz.ts másolata.
// A thinking blokkokat szürkén írjuk ki, és változtatás nélkül visszakerülnek az előzménybe.
// Indítás:  pnpm szint2:monolog

import Anthropic from "@anthropic-ai/sdk";
import { capexEszkoz, capexEszkozLeiras } from "./kalkulator-eszkozok.ts";

const SZURKE: string = "\x1b[90m";
const SZIN_VEGE: string = "\x1b[0m";
const GONDOLKODAS = { type: "adaptive", display: "summarized" } as const;

function belsoMonologKiir(tartalom: Anthropic.ContentBlock[]): void {
  let voltBlokk: boolean = false;
  for (const blokk of tartalom) {
    if (blokk.type === "thinking") {
      voltBlokk = true;
      console.log(`${SZURKE}💭 belső monológ (magyarul):${SZIN_VEGE}`);
      const szoveg: string = blokk.thinking.trim();
      if (szoveg === "") console.log(`${SZURKE}   (a modell gondolkodott, de a szövegét nem adta vissza)${SZIN_VEGE}`);
      else for (const sor of szoveg.split("\n")) console.log(`${SZURKE}   ${sor}${SZIN_VEGE}`);
    } else if (blokk.type === "redacted_thinking") {
      voltBlokk = true;
      console.log(`${SZURKE}💭 belső monológ: titkosított blokk, nem olvasható${SZIN_VEGE}`);
    }
  }
  if (!voltBlokk) console.log(`${SZURKE}💭 belső monológ: ebben a körben nem jött thinking blokk${SZIN_VEGE}`);
}

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";
const eszkozok: Anthropic.Tool[] = [capexEszkozLeiras];
const rendszerPrompt: string = `A gondolkodásod nyelve magyar: a thinking összefoglaló magyar mondatokból áll, angol mondat nélkül.
ROI-tanácsadó vagy. Az egyszeri költséget csak a capex_szamol eszközzel számold, fejben ne.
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

console.log("\n=== 2. ELSŐ HÍVÁS ===");
const elsoValasz: Anthropic.Message = await kliens.messages.create({
  model: MODELL,
  thinking: GONDOLKODAS,
  output_config: { effort: "max" },
  max_tokens: 16000,
  system: rendszerPrompt,
  tools: eszkozok,
  messages: uzenetek,
});
belsoMonologKiir(elsoValasz.content);
console.log("Miért állt meg a modell:", elsoValasz.stop_reason);
uzenetek.push({ role: "assistant", content: elsoValasz.content });

const eszkozKeres = elsoValasz.content.find((blokk) => blokk.type === "tool_use");
if (eszkozKeres === undefined) {
  console.log("A modell nem kért eszközt. Ennyit válaszolt:");
  for (const blokk of elsoValasz.content) if (blokk.type === "text") console.log(blokk.text);
  process.exit(0);
}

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

uzenetek.push({
  role: "user",
  content: [{ type: "tool_result", tool_use_id: eszkozKeres.id, content: eredmeny, is_error: hibas }],
});

console.log("\n=== 4. MÁSODIK HÍVÁS ===");
const masodikValasz: Anthropic.Message = await kliens.messages.create({
  model: MODELL,
  thinking: GONDOLKODAS,
  output_config: { effort: "max" },
  max_tokens: 16000,
  system: rendszerPrompt,
  tools: eszkozok,
  messages: uzenetek,
});
belsoMonologKiir(masodikValasz.content);
console.log("Miért állt meg a modell:", masodikValasz.stop_reason);

console.log("\n=== 5. VÁLASZ ===");
for (const blokk of masodikValasz.content) if (blokk.type === "text") console.log(blokk.text);
console.log(`\n--- Összesen ${uzenetek.length + 1} üzenet lett a beszélgetésből, és pontosan 2 modellhívás ---`);
