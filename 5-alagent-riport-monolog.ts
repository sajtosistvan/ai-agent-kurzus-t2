//
// >>> BELSŐ MONOLÓG VÁLTOZAT <<<  Ez az 5-alagent-riport.ts másolata.
// A fő agent, a kalkulátor-agent és a riport-agent monológja is látszik.
// A riport-híváson a gondolkodás itt IS be van kapcsolva, 16000 token kerettel,
// és [GUARDRAIL] jelzi, ha a szöveg emiatt nem készül el.
// Indítás:  pnpm szint5:monolog

import Anthropic from "@anthropic-ai/sdk";
import {
  capexEszkoz,
  capexEszkozLeiras,
  riportFigyelmeztetes,
  riportSzoveg,
  roiEszkoz,
  roiEszkozLeiras,
} from "./kalkulator-eszkozok.ts";
import { jsonlNaplo } from "./jsonl-naplo.ts";

const SZURKE: string = "\x1b[90m";
const SZIN_VEGE: string = "\x1b[0m";
const GONDOLKODAS = { type: "adaptive", display: "summarized" } as const;
const BEHUZAS: string = "      [kalkulátor-agent] ";
const RIPORT_BEHUZAS: string = "      [riport-agent] ";

function belsoMonologKiir(tartalom: Anthropic.ContentBlock[], behuzas: string): void {
  let voltBlokk: boolean = false;
  for (const blokk of tartalom) {
    if (blokk.type === "thinking") {
      voltBlokk = true;
      console.log(`${behuzas}${SZURKE}💭 belső monológ (magyarul):${SZIN_VEGE}`);
      const szoveg: string = blokk.thinking.trim();
      if (szoveg === "") console.log(`${behuzas}${SZURKE}   (a szövegét nem adta vissza)${SZIN_VEGE}`);
      else for (const sor of szoveg.split("\n")) console.log(`${behuzas}${SZURKE}   ${sor}${SZIN_VEGE}`);
    } else if (blokk.type === "redacted_thinking") {
      voltBlokk = true;
      console.log(`${behuzas}${SZURKE}💭 belső monológ: titkosított blokk${SZIN_VEGE}`);
    }
  }
  if (!voltBlokk) console.log(`${behuzas}${SZURKE}💭 belső monológ: ebben a körben nem jött thinking blokk${SZIN_VEGE}`);
}

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";

const kerdesElore: string =
  process.argv[2] ??
  `Könyvelőiroda vagyunk. Havonta 1200 bejövő számlát rögzítünk kézzel, egy számla 5 perc.
A könyvelő teljes óraköltsége 6000 Ft. Az agent a munka 70 százalékát tudná átvenni.
Az AI-használat havi 40 000 Ft lenne.
Egy fejlesztési hónap 850.000 Forint.
A fejlesztés 3 hónap, utána 4 hónap alatt éri el a teljes hatást. Megéri?`;

console.log("\n=== FŐ AGENT: 1. PROMPT ===");
console.log(kerdesElore);

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}
const kliens: Anthropic = new Anthropic();
const naplo = jsonlNaplo("szint-5-monolog");

const kalkulatorEszkozok: Anthropic.Tool[] = [capexEszkozLeiras, roiEszkozLeiras];
const kalkulatorPrompt: string = `A gondolkodásod nyelve magyar: a thinking összefoglaló magyar mondatokból áll, angol mondat nélkül.
Hard-ROI kalkulátor agent vagy. Fejben ne számolj, szöveget ne fogalmazz.
1. capex_szamol a fejlesztés hónapjaiból.
2. roi_szamol, az egyszeri_koltseg_ft mezőbe a capex_ft kerül. Mutató: megterules_ido, hacsak a kérdés mást nem kér.
Ha egy szám hiányzik, egy mondatban írd meg, mi hiányzik, és ne hívj eszközt.
Ha kész a számolás, egyetlen szó: kész.`;
const KALKULATOR_MAX_KOR: number = 6;

async function kalkulatorAgent(kerdes: string): Promise<string> {
  const belso: Anthropic.MessageParam[] = [{ role: "user", content: kerdes }];
  const szamitasok: { eszkoz: string; eredmeny: string }[] = [];

  for (let kor = 1; kor <= KALKULATOR_MAX_KOR; kor++) {
    console.log(`${BEHUZAS}--- ${kor}. belső kör ---`);
    const valasz: Anthropic.Message = await kliens.messages.create({
      model: MODELL,
      thinking: GONDOLKODAS,
      output_config: { effort: "max" },
      max_tokens: 16000,
      system: kalkulatorPrompt,
      tools: kalkulatorEszkozok,
      messages: belso,
    });
    belsoMonologKiir(valasz.content, BEHUZAS);
    belso.push({ role: "assistant", content: valasz.content });
    console.log(`${BEHUZAS}miért állt meg: ${valasz.stop_reason}`);

    if (valasz.stop_reason !== "tool_use") return JSON.stringify({ kerdes, szamitasok });

    const eredmenyek: Anthropic.ToolResultBlockParam[] = [];
    for (const blokk of valasz.content) {
      if (blokk.type !== "tool_use") continue;
      console.log(`${BEHUZAS}eszközt kér: ${blokk.name}`, blokk.input);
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
      console.log(`${BEHUZAS}${hibas ? "HIBA:" : "eredmény:"} ${eredmeny}`);
      if (!hibas) szamitasok.push({ eszkoz: blokk.name, eredmeny });
      eredmenyek.push({ type: "tool_result", tool_use_id: blokk.id, content: eredmeny, is_error: hibas });
    }
    belso.push({ role: "user", content: eredmenyek });
  }
  return `A kalkulátor-agent ${KALKULATOR_MAX_KOR} kör alatt nem végzett.`;
}

const riportPrompt: string = `A gondolkodásod nyelve magyar: a thinking összefoglaló magyar mondatokból áll, angol mondat nélkül.
Befektetési összefoglalót írsz. Magyarul, legfeljebb 6 sorban.
A felhasználói üzenet a kalkulátor nyers JSON-ja. Fejben ne számolj.
Csak olyan számot írj le, ami a JSON-ban szerepel.
A végén: megéri-e, mikor térül meg, és mi a legnagyobb bizonytalanság.`;

async function riportAgent(szamokJson: string): Promise<string> {
  const valasz: Anthropic.Message = await kliens.messages.create({
    model: MODELL,
    thinking: GONDOLKODAS,
    output_config: { effort: "max" },
    max_tokens: 16000,
    system: riportPrompt,
    messages: [{ role: "user", content: szamokJson }],
  });
  belsoMonologKiir(valasz.content, RIPORT_BEHUZAS);
  const szoveg: string = riportSzoveg(valasz.content);
  const figyelmeztetes: string | null = riportFigyelmeztetes({ stopReason: valasz.stop_reason, szoveg });
  naplo.ir({ szerep: "riport", stop_reason: valasz.stop_reason, ki_token: valasz.usage.output_tokens });
  if (figyelmeztetes) {
    console.log(`${RIPORT_BEHUZAS}${figyelmeztetes}`);
    if (szoveg === "") throw new Error(figyelmeztetes);
  }
  return szoveg;
}

const foEszkozok: Anthropic.Tool[] = [
  {
    name: "kalkulator_agent",
    description: "Megkérdezi a kalkulátor-agentet. Nyers JSON-t ad vissza.",
    input_schema: {
      type: "object",
      properties: { kerdes: { type: "string" } },
      required: ["kerdes"],
    },
  },
  {
    name: "riport_agent",
    description: "A kalkulátor JSON-jából magyar összefoglalót ír.",
    input_schema: {
      type: "object",
      properties: { szamok_json: { type: "string" } },
      required: ["szamok_json"],
    },
  },
];

const foPrompt: string = `A gondolkodásod nyelve magyar: a thinking összefoglaló magyar mondatokból áll, angol mondat nélkül.
Befektetés-tanácsadó vagy. Te nem számolsz, és az összefoglalót sem te írod.
1. Hívd a kalkulator_agent eszközt a felhasználó kérdésével.
2. A kapott JSON-t változtatás nélkül add a riport_agentnek.
3. A riport szövegét add vissza a felhasználónak.
Ha a kalkulátor hiányzó számot jelez, kérdezz rá, és ne hívj riportot.`;

const kerdes: string = kerdesElore;
console.log("Napló:", naplo.ut);

const foUzenetek: Anthropic.MessageParam[] = [{ role: "user", content: kerdes }];
const FO_MAX_KOR: number = 8;
let kesz: boolean = false;

for (let kor = 1; kor <= FO_MAX_KOR; kor++) {
  console.log(`\n=== FŐ AGENT: 2. HÍVÁS, ${kor}. kör ===`);
  const valasz: Anthropic.Message = await kliens.messages.create({
    model: MODELL,
    thinking: GONDOLKODAS,
    output_config: { effort: "max" },
    max_tokens: 16000,
    system: foPrompt,
    tools: foEszkozok,
    messages: foUzenetek,
  });
  belsoMonologKiir(valasz.content, "");
  foUzenetek.push({ role: "assistant", content: valasz.content });
  console.log("Miért állt meg a fő agent:", valasz.stop_reason);

  if (valasz.stop_reason !== "tool_use") {
    console.log("\n=== FŐ AGENT: 3. VÁLASZ ===");
    let voltSzoveg: boolean = false;
    for (const blokk of valasz.content) {
      if (blokk.type === "text" && blokk.text.trim() !== "") {
        voltSzoveg = true;
        console.log(blokk.text);
      }
    }
    if (!voltSzoveg) console.log("[GUARDRAIL] A fő agent nem adott szöveget. stop_reason:", valasz.stop_reason);
    kesz = true;
    break;
  }

  const eszkozEredmenyek: Anthropic.ToolResultBlockParam[] = [];
  for (const blokk of valasz.content) {
    if (blokk.type !== "tool_use") continue;
    console.log(`A fő agent eszközt kér: ${blokk.name}`);
    const bemenet = blokk.input as Record<string, unknown>;
    let eredmeny: string;
    let hibas: boolean = false;
    try {
      if (blokk.name === "kalkulator_agent") {
        console.log("   >>> elindul a kalkulátor-agent >>>");
        eredmeny = await kalkulatorAgent(String(bemenet.kerdes ?? kerdes));
        console.log("   <<< a kalkulátor-agent végzett <<<");
      } else if (blokk.name === "riport_agent") {
        console.log("   >>> elindul a riport-agent >>>");
        eredmeny = await riportAgent(String(bemenet.szamok_json ?? ""));
        console.log("   <<< a riport-agent végzett <<<");
      } else throw new Error("Nincs ilyen eszköz: " + blokk.name);
    } catch (hiba) {
      eredmeny = "Hiba: " + (hiba as Error).message;
      hibas = true;
    }
    console.log(`  -> a fő agent megkapja: ${eredmeny.slice(0, 220)}`);
    eszkozEredmenyek.push({ type: "tool_result", tool_use_id: blokk.id, content: eredmeny, is_error: hibas });
  }
  foUzenetek.push({ role: "user", content: eszkozEredmenyek });
}

if (!kesz) console.log(`\n[GUARDRAIL] A fő ciklus ${FO_MAX_KOR} kör után leállt.`);
console.log(`\n--- A fő agent előzménye: ${foUzenetek.length} üzenet ---`);
