//
// >>> BELSŐ MONOLÓG VÁLTOZAT <<<  Ez a 1-kerdes-valasz.ts másolata, egyetlen különbséggel:
// a modell gondolkodását (thinking blokkok) is kiírjuk, szürkén, "💭 belső monológ" címkével.
// 1. SZINT: egy sima modellhívás. Nincs eszköz, nincs ciklus.
//
// Indítás:  pnpm szint1:monolog

import Anthropic from "@anthropic-ai/sdk";

const SZURKE: string = "\x1b[90m";
const SZIN_VEGE: string = "\x1b[0m";
// A claude-haiku-5-5 a nyers gondolatmenetet nem adja vissza. A thinking blokk összefoglaló,
// és alapból üres (display: "omitted"). A kézi budget_tokens mód 400-as hibát ad.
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
  if (!voltBlokk) {
    console.log(`${SZURKE}💭 belső monológ: ebben a körben nem jött thinking blokk${SZIN_VEGE}`);
  }
}

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";
const rendszerPrompt: string = `A gondolkodásod nyelve magyar: a thinking összefoglaló magyar mondatokból áll, angol mondat nélkül.
ROI-tanácsadó vagy egy AI-bevezetési csapatban.
Nincs kalkulátorod. Megtérülést, forintot és hónapszámot ne találj ki.
Ha a kérdés számolást kér, mondd meg őszintén, hogy számolni nem tudsz, és sorold fel, milyen számok kellenének.
Magyarul, tömören válaszolj, legfeljebb 6 sorban.`;

const kerdes: string =
  process.argv[2] ??
  `Könyvelőiroda vagyunk. Havonta 1200 bejövő számlát rögzítünk kézzel, egy számla 5 perc.
A könyvelő teljes óraköltsége 6000 Ft. Mikor térül meg, ha agentre bízzuk?`;

console.log("\n=== 1. PROMPT ===");
console.log("Rendszerprompt:\n" + rendszerPrompt);
console.log("\nKérdés:\n" + kerdes);

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}
const kliens: Anthropic = new Anthropic();

console.log("\n=== 2. HÍVÁS ===");
console.log("Elküldve a modellnek, várunk a válaszra...");

const valasz: Anthropic.Message = await kliens.messages.create({
  model: MODELL,
  thinking: GONDOLKODAS,
  output_config: { effort: "max" },
  max_tokens: 16000,
  system: rendszerPrompt,
  messages: [{ role: "user", content: kerdes }],
});

belsoMonologKiir(valasz.content);

console.log("\n=== 3. VÁLASZ ===");
let voltSzoveg: boolean = false;
for (const blokk of valasz.content) {
  if (blokk.type === "text" && blokk.text.trim() !== "") {
    voltSzoveg = true;
    console.log(blokk.text);
  }
}
if (!voltSzoveg) console.log("[GUARDRAIL] A modell nem adott szöveget. stop_reason:", valasz.stop_reason);

console.log("\n--- Mi történt a háttérben ---");
console.log("Miért állt meg a modell:", valasz.stop_reason);
console.log("Bemenő tokenek:", valasz.usage.input_tokens);
console.log("Kimenő tokenek:", valasz.usage.output_tokens);
console.log("Gondolkodás token:", valasz.usage.output_tokens_details?.thinking_tokens ?? 0);
