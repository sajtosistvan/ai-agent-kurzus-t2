// 6. SZINT: streaming. Ugyanaz az agent loop, mint a 3. szinten,
// de a válasz nem egyben érkezik, hanem darabonként.
//
// Egyetlen dolog változik a 3. szinthez képest:
//   messages.create  megvárja a teljes választ, és egyben adja vissza
//   messages.stream  eseményeket küld, ahogy a modell írja a választ
//
// Mit figyelj a terminálban:
//   - a szöveg darabonként jelenik meg, nem egyszerre
//   - az eszközhívás bemenete is darabokban jön (szürkével), és csak
//     a blokk végén lesz belőle érvényes JSON
//   - a ciklus csak a teljes üzenet után dönt a következő körről
//
// A streaming nem gyorsítja a modellt: a teljes válasz ugyanannyi ideig tart,
// csak az első szót hamarabb látod.
//
// Olvasd felülről lefelé. Indítás:  pnpm szint6
// Saját kérdéssel:  pnpm szint6 -- "Ide írd a folyamat leírását"

import Anthropic from "@anthropic-ai/sdk";
import { capexEszkoz, capexEszkozLeiras, roiEszkoz, roiEszkozLeiras } from "./kalkulator-eszkozok.ts";
import { jsonlNaplo } from "./jsonl-naplo.ts";

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";
const GONDOLKODAS = { type: "disabled" } as const;

const eszkozok: Anthropic.Tool[] = [capexEszkozLeiras, roiEszkozLeiras];

const rendszerPrompt: string = `ROI-tanácsadó vagy. Fejben ne számolj.
Először a capex_szamol eszköz adja az egyszeri költséget a fejlesztés hónapjaiból.
Utána a roi_szamol eszköz számol, az egyszeri_koltseg_ft mezőbe a capex_ft értéket írd.
A kérdéshez a megterules_ido mutató kell, hacsak a felhasználó mást nem kér.
Ha egy szám hiányzik, ne találd ki: egy mondatban kérdezz rá, és ne hívj eszközt.
Ha egy eszköz hibát ad, ne ismételd ugyanazzal a bemenettel. Mondd meg, mi a baj.
Magyarul, tömören válaszolj, legfeljebb 8 sorban. Csak olyan számot írj le, amit a felhasználó mondott vagy egy eszköz adott.`;

const kerdes: string =
  process.argv[2] ??
  `Könyvelőiroda vagyunk. Havonta 1200 bejövő számlát rögzítünk kézzel, egy számla 5 perc.
A könyvelő teljes óraköltsége 6000 Ft. Az agent a munka 70 százalékát tudná átvenni.
Az AI-használat havi 40 000 Ft lenne.
A fejlesztés 3 hónap, utána 4 hónap alatt éri el a teljes hatást. Mikor térül meg?`;

console.log("\n=== 1. PROMPT ===");
console.log(kerdes);

const uzenetek: Anthropic.MessageParam[] = [{ role: "user", content: kerdes }];

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}
const kliens: Anthropic = new Anthropic();
const MAX_KOR: number = 8;
const naplo = jsonlNaplo("szint-6");

// A darabokban érkező eszközbemenetet szürkével írjuk ki, hogy elváljon a szövegtől.
const szurke = (szoveg: string): string => `\x1b[90m${szoveg}\x1b[0m`;
console.log("Napló:", naplo.ut);

let kesz: boolean = false;

for (let kor = 1; kor <= MAX_KOR; kor++) {
  console.log(`\n=== 2. HÍVÁS, ${kor}. kör ===`);

  // ÚJ: create helyett stream. A hívás azonnal visszatér egy eseményfolyammal.
  const folyam = kliens.messages.stream({
    model: MODELL,
    max_tokens: 1500,
    thinking: GONDOLKODAS,
    system: rendszerPrompt,
    tools: eszkozok,
    messages: uzenetek,
  });

  // ÚJ: az eseményeket egyenként kapjuk meg, ahogy a modell írja a választ.
  let darabSzam: number = 0;
  for await (const esemeny of folyam) {
    // Új blokk kezdődik: ha eszközhívás, kiírjuk a nevét.
    if (esemeny.type === "content_block_start" && esemeny.content_block.type === "tool_use") {
      process.stdout.write(`\n[STREAM] eszközhívás indul: ${esemeny.content_block.name}  bemenet: `);
    }
    if (esemeny.type === "content_block_delta") {
      darabSzam++;
      // A válasz szövegének egy darabja: azonnal kiírjuk, sortörés nélkül.
      if (esemeny.delta.type === "text_delta") process.stdout.write(esemeny.delta.text);
      // Az eszköz bemenetének egy darabja: ez így még nem érvényes JSON.
      if (esemeny.delta.type === "input_json_delta") process.stdout.write(szurke(esemeny.delta.partial_json));
    }
  }
  console.log(`\n[STREAM] ${darabSzam} darabban érkezett`);

  // ÚJ: a darabokból az SDK összerakja a teljes üzenetet. Innen minden ugyanaz, mint a 3. szinten.
  const valasz: Anthropic.Message = await folyam.finalMessage();

  uzenetek.push({ role: "assistant", content: valasz.content });
  console.log("Miért állt meg a modell:", valasz.stop_reason);
  naplo.ir({
    kor,
    stop_reason: valasz.stop_reason,
    be_token: valasz.usage.input_tokens,
    ki_token: valasz.usage.output_tokens,
  });

  if (valasz.stop_reason !== "tool_use") {
    // A szöveget már kiírtuk darabonként, itt csak ellenőrizzük, hogy volt-e.
    let voltSzoveg: boolean = false;
    for (const blokk of valasz.content) {
      if (blokk.type === "text" && blokk.text.trim() !== "") voltSzoveg = true;
    }
    if (!voltSzoveg) console.log("[GUARDRAIL] A modell nem adott szöveget. stop_reason:", valasz.stop_reason);
    kesz = true;
    break;
  }

  const eszkozEredmenyek: Anthropic.ToolResultBlockParam[] = [];

  for (const blokk of valasz.content) {
    if (blokk.type !== "tool_use") continue;

    console.log(`A modell eszközt kér: ${blokk.name}`, blokk.input);

    let eredmeny: string;
    let hibas: boolean = false;
    try {
      if (blokk.name === "capex_szamol") eredmeny = capexEszkoz(blokk.input);
      else if (blokk.name === "roi_szamol") eredmeny = roiEszkoz(blokk.input);
      else throw new Error("Nincs ilyen eszköz: " + blokk.name);
    } catch (hiba) {
      eredmeny = "Hiba: " + (hiba as Error).message;
      hibas = true;
    }
    console.log(hibas ? "  [GUARDRAIL] vagy hiba:" : "  -> eredmény:", eredmeny);
    naplo.ir({ kor, eszkoz: blokk.name, bemenet: blokk.input, eredmeny, hibas });

    eszkozEredmenyek.push({
      type: "tool_result",
      tool_use_id: blokk.id,
      content: eredmeny,
      is_error: hibas,
    });
  }

  uzenetek.push({ role: "user", content: eszkozEredmenyek });
}

if (!kesz) {
  console.log(`\n[GUARDRAIL] A ciklus ${MAX_KOR} kör után leállt, a modell nem végzett.`);
}
console.log(`\n--- Összesen ${uzenetek.length} üzenet lett a beszélgetésből ---`);
