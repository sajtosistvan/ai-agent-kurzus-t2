//
// >>> BELSŐ MONOLÓG VÁLTOZAT <<<  Ez a 3-agent-loop.ts másolata.
// Minden körben kiírjuk a thinking blokkot, és az egész assistant üzenet visszamegy az előzménybe.
// Indítás:  pnpm szint3:monolog

import Anthropic from "@anthropic-ai/sdk";
import { capexEszkoz, capexEszkozLeiras, roiEszkoz, roiEszkozLeiras } from "./kalkulator-eszkozok.ts";
import { jsonlNaplo } from "./jsonl-naplo.ts";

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
const eszkozok: Anthropic.Tool[] = [capexEszkozLeiras, roiEszkozLeiras];
const rendszerPrompt: string = `A gondolkodásod nyelve magyar: a thinking összefoglaló magyar mondatokból áll, angol mondat nélkül.
ROI-tanácsadó vagy. Fejben ne számolj.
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
const naplo = jsonlNaplo("szint-3-monolog");
console.log("Napló:", naplo.ut);
let kesz: boolean = false;

for (let kor = 1; kor <= MAX_KOR; kor++) {
  console.log(`\n=== 2. HÍVÁS, ${kor}. kör ===`);
  const valasz: Anthropic.Message = await kliens.messages.create({
    model: MODELL,
    thinking: GONDOLKODAS,
    output_config: { effort: "max" },
    max_tokens: 16000,
    system: rendszerPrompt,
    tools: eszkozok,
    messages: uzenetek,
  });
  belsoMonologKiir(valasz.content);
  uzenetek.push({ role: "assistant", content: valasz.content });
  console.log("Miért állt meg a modell:", valasz.stop_reason);
  naplo.ir({
    kor,
    stop_reason: valasz.stop_reason,
    ki_token: valasz.usage.output_tokens,
    gondolkodas_token: valasz.usage.output_tokens_details?.thinking_tokens ?? 0,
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
    if (!voltSzoveg || valasz.stop_reason === "max_tokens") {
      console.log("[GUARDRAIL] A válasz üres vagy max_tokens miatt félbeszakadt. stop_reason:", valasz.stop_reason);
    }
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
    eszkozEredmenyek.push({ type: "tool_result", tool_use_id: blokk.id, content: eredmeny, is_error: hibas });
  }
  uzenetek.push({ role: "user", content: eszkozEredmenyek });
}

if (!kesz) console.log(`\n[GUARDRAIL] A ciklus ${MAX_KOR} kör után leállt, a modell nem végzett.`);
console.log(`\n--- Összesen ${uzenetek.length} üzenet lett a beszélgetésből ---`);
