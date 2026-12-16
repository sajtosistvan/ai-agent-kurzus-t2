// 3. SZINT: az agent loop, két eszközzel.
//
// A 2. szinten pontosan két hívás volt, kézzel leírva, és egyetlen eszköz.
// Itt a modell maga láncolja a két eszközt:
//   capex_szamol   fejlesztés hónapjai -> egyszeri költség
//   roi_szamol     a többi szám + a CAPEX -> megtérülés
//
// A ciklus:  kérés a modellnek -> a modell eszközt kér -> a kódunk lefuttatja
//            -> az eredmény visszamegy -> ... -> a modell válaszol (end_turn).
//
// Két új dolog a 2. szinthez képest:
//   MAX_KOR  a ciklus nem futhat a végtelenségig
//   is_error ha egy eszköz hibázik, a modell más utat próbálhat
//
// Olvasd felülről lefelé. Indítás:  pnpm szint3
// Saját kérdéssel:  pnpm szint3 -- "Ide írd a folyamat leírását"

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
const naplo = jsonlNaplo("szint-3");
console.log("Napló:", naplo.ut);

let kesz: boolean = false;

for (let kor = 1; kor <= MAX_KOR; kor++) {
  console.log(`\n=== 2. HÍVÁS, ${kor}. kör ===`);

  const valasz: Anthropic.Message = await kliens.messages.create({
    model: MODELL,
    max_tokens: 1500,
    thinking: GONDOLKODAS,
    system: rendszerPrompt,
    tools: eszkozok,
    messages: uzenetek,
  });

  uzenetek.push({ role: "assistant", content: valasz.content });
  console.log("Miért állt meg a modell:", valasz.stop_reason);
  naplo.ir({
    kor,
    stop_reason: valasz.stop_reason,
    be_token: valasz.usage.input_tokens,
    ki_token: valasz.usage.output_tokens,
  });

  if (valasz.stop_reason !== "tool_use") {
    console.log("\n=== 3. VÁLASZ ===");
    let voltSzoveg: boolean = false;
    for (const blokk of valasz.content) {
      if (blokk.type === "text" && blokk.text.trim() !== "") {
        voltSzoveg = true;
        console.log(blokk.text);
      }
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
