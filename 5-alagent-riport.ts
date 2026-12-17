// 5. SZINT: az "agent mint eszköz" minta.
//
// Két agent van, egymásba ágyazva:
//
//   FŐ AGENT: befektetés-tanácsadó. Eszközei:
//     kalkulator_agent   EZ MAGA EGY AGENT: capex_szamol, majd roi_szamol, saját ciklussal
//     riport_agent       EZ IS EGY AGENT: egy hívás, eszköz nélkül, a számokból szöveget ír
//
// A fő agent nem számol. A kalkulátor-agent visszaadja a nyers JSON-t.
// A riport-agent ebből írja a magyar összefoglalót. A gondolkodás a riporton ki van kapcsolva,
// mert a thinking token beleszámít a max_tokens-be, és elfogyhat a szöveg előtt.
//
// A belső sorok behúzva, [kalkulátor-agent] vagy [riport-agent] előtaggal jönnek.
//
// Olvasd felülről lefelé. Indítás:  pnpm szint5
// Saját kérdéssel:  pnpm szint5 -- "Ide írd a folyamat leírását"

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

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";
const GONDOLKODAS_KI = { type: "disabled" } as const;
const BEHUZAS: string = "      [kalkulátor-agent] ";
const RIPORT_BEHUZAS: string = "      [riport-agent] ";

const kerdesElore: string =
  process.argv[2] ??
  `Könyvelőiroda vagyunk. Havonta 1200 bejövő számlát rögzítünk kézzel, egy számla 5 perc.
A könyvelő teljes óraköltsége 6000 Ft. Az agent a munka 70 százalékát tudná átvenni.
Az AI-használat havi 40 000 Ft lenne.
A fejlesztés 3 hónap, utána 4 hónap alatt éri el a teljes hatást.
Egy fejlesztési hónap 800.000 Forint.
Megéri?`;

console.log("\n=== FŐ AGENT: 1. PROMPT ===");
console.log(kerdesElore);

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}
const kliens: Anthropic = new Anthropic();
const naplo = jsonlNaplo("szint-5");

// ============================================================
// A. A KALKULÁTOR-AGENT: saját prompt, saját uzenetek, saját ciklus
// ============================================================

const kalkulatorEszkozok: Anthropic.Tool[] = [capexEszkozLeiras, roiEszkozLeiras];
const kalkulatorPrompt: string = `Hard-ROI kalkulátor agent vagy. Fejben ne számolj, szöveget ne fogalmazz.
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
      max_tokens: 1500,
      thinking: GONDOLKODAS_KI,
      system: kalkulatorPrompt,
      tools: kalkulatorEszkozok,
      messages: belso,
    });
    belso.push({ role: "assistant", content: valasz.content });
    console.log(`${BEHUZAS}miért állt meg: ${valasz.stop_reason}`);
    naplo.ir({ szerep: "kalkulator", kor, stop_reason: valasz.stop_reason });

    if (valasz.stop_reason !== "tool_use") {
      const csomag: string = JSON.stringify({ kerdes, szamitasok });
      console.log(`${BEHUZAS}nyers JSON -> vissza a fő agentnek`);
      return csomag;
    }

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

// ============================================================
// B. A RIPORT-AGENT: egy hívás, eszköz nélkül
// ============================================================

const riportPrompt: string = `Befektetési összefoglalót írsz. Magyarul, legfeljebb 6 sorban.
A felhasználói üzenet a kalkulátor nyers JSON-ja. Fejben ne számolj.
Csak olyan számot írj le, ami a JSON-ban szerepel. Ha egy számítás hibás vagy hiányzik, azt mondd ki.
A végén: megéri-e, mikor térül meg, és mi a legnagyobb bizonytalanság.`;

async function riportAgent(szamokJson: string): Promise<string> {
  console.log(`${RIPORT_BEHUZAS}egy hívás, eszköz nélkül, gondolkodás kikapcsolva`);
  const valasz: Anthropic.Message = await kliens.messages.create({
    model: MODELL,
    max_tokens: 1500,
    thinking: GONDOLKODAS_KI,
    system: riportPrompt,
    messages: [{ role: "user", content: szamokJson }],
  });
  const szoveg: string = riportSzoveg(valasz.content);
  const figyelmeztetes: string | null = riportFigyelmeztetes({ stopReason: valasz.stop_reason, szoveg });
  naplo.ir({
    szerep: "riport",
    stop_reason: valasz.stop_reason,
    ki_token: valasz.usage.output_tokens,
    blokkok: valasz.content.map((b) => b.type),
  });
  if (figyelmeztetes) {
    console.log(`${RIPORT_BEHUZAS}${figyelmeztetes}`);
    if (szoveg === "") throw new Error(figyelmeztetes);
  }
  console.log(`${RIPORT_BEHUZAS}szöveg -> vissza a fő agentnek`);
  return szoveg;
}

// ============================================================
// C. A FŐ AGENT
// ============================================================

const foEszkozok: Anthropic.Tool[] = [
  {
    name: "kalkulator_agent",
    description: "Megkérdezi a kalkulátor-agentet. Adj át neki a folyamat leírását. Nyers JSON-t ad vissza, szöveget nem.",
    input_schema: {
      type: "object",
      properties: { kerdes: { type: "string", description: "A folyamat leírása a számokkal együtt" } },
      required: ["kerdes"],
    },
  },
  {
    name: "riport_agent",
    description: "A kalkulátor JSON-jából magyar befektetési összefoglalót ír. Számolni nem tud.",
    input_schema: {
      type: "object",
      properties: { szamok_json: { type: "string", description: "A kalkulator_agent nyers válasza, változtatás nélkül" } },
      required: ["szamok_json"],
    },
  },
];

const foPrompt: string = `Befektetés-tanácsadó vagy. Te nem számolsz, és az összefoglalót sem te írod.
1. Hívd a kalkulator_agent eszközt a felhasználó kérdésével.
2. A kapott JSON-t változtatás nélkül add a riport_agentnek.
3. A riport szövegét add vissza a felhasználónak, ne írd át a számokat.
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
    max_tokens: 1500,
    thinking: GONDOLKODAS_KI,
    system: foPrompt,
    tools: foEszkozok,
    messages: foUzenetek,
  });
  foUzenetek.push({ role: "assistant", content: valasz.content });
  console.log("Miért állt meg a fő agent:", valasz.stop_reason);
  naplo.ir({ szerep: "fo", kor, stop_reason: valasz.stop_reason });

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
      } else {
        throw new Error("Nincs ilyen eszköz: " + blokk.name);
      }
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
