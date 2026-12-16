// 1. SZINT: egy sima modellhívás. Nincs eszköz, nincs ciklus.
//
// Olvasd felülről lefelé: a fájl pontosan ebben a sorrendben fut le.
// Három rész van benne: 1. PROMPT, 2. HÍVÁS, 3. VÁLASZ.
//
// A forgatókönyv: ROI-tanácsadó. A kérdésre a modell NEM tud jól válaszolni,
// mert nincs kalkulátora. Ezt a hiányt pótolják a következő szintek eszközei.
//
// Indítás:  pnpm szint1
// Saját kérdéssel:  pnpm szint1 -- "Ide írd a kérdésed"

import Anthropic from "@anthropic-ai/sdk";

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";
// A Haiku 5.5 alapból gondolkodik, és az beleszámít a max_tokens-be. Itt kikapcsoljuk,
// hogy a keret a válasz szövegé legyen.
const GONDOLKODAS = { type: "disabled" } as const;

// ============================================================
// 1. PROMPT: mit kérünk, és milyen szerepben
// ============================================================

const rendszerPrompt: string = `ROI-tanácsadó vagy egy AI-bevezetési csapatban.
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

// ============================================================
// 2. HÍVÁS: egyetlen kérés megy a modellnek
// ============================================================

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}

const kliens: Anthropic = new Anthropic();

console.log("\n=== 2. HÍVÁS ===");
console.log("Elküldve a modellnek, várunk a válaszra...");

const valasz: Anthropic.Message = await kliens.messages.create({
  model: MODELL,
  max_tokens: 1500,
  thinking: GONDOLKODAS,
  system: rendszerPrompt,
  messages: [{ role: "user", content: kerdes }],
});

// ============================================================
// 3. VÁLASZ: kiírjuk, amit a modell visszaadott
// ============================================================

console.log("\n=== 3. VÁLASZ ===");

let voltSzoveg: boolean = false;
for (const blokk of valasz.content) {
  if (blokk.type === "text" && blokk.text.trim() !== "") {
    voltSzoveg = true;
    console.log(blokk.text);
  }
}
if (!voltSzoveg) {
  console.log("[GUARDRAIL] A modell nem adott szöveget. stop_reason:", valasz.stop_reason);
}

console.log("\n--- Mi történt a háttérben ---");
console.log("Miért állt meg a modell:", valasz.stop_reason);
console.log("Bemenő tokenek:", valasz.usage.input_tokens);
console.log("Kimenő tokenek:", valasz.usage.output_tokens);
