// 4. SZINT: beszélgetés (memória), visszakérdezés és guardrail.
//
// A 3. szinten egy kérdés volt, és a program véget ért. Itt kérdezhetsz tovább,
// és a modell emlékszik az eddigiekre. Például: "És ha csak az 50 százalékát veszi át?"
//
// Két új dolog a 3. szinthez képest:
//   1. MEMÓRIA     az uzenetek lista a ciklusokon KÍVÜL él
//   2. GUARDRAIL   a fejlesztés legfeljebb 24 hónap, az átvett arány 0 és 1 között.
//                  A MI KÓDUNK utasítja el, a kalkulátor meg se hívódik.
//
// Ha egy szám hiányzik, a modell visszakérdez, és nem számol. Üres sor vagy "vége": kilépés.
//
// Olvasd felülről lefelé. Indítás:  pnpm szint4

import Anthropic from "@anthropic-ai/sdk";
import { capexEszkoz, capexEszkozLeiras, roiEszkoz, roiEszkozLeiras } from "./kalkulator-eszkozok.ts";
import { jsonlNaplo } from "./jsonl-naplo.ts";
import { kilepes, sorBeolvas } from "./sor-beolvas.ts";

const MODELL: string = process.env.MODELL || "claude-haiku-5-5";
const GONDOLKODAS = { type: "disabled" } as const;
const eszkozok: Anthropic.Tool[] = [capexEszkozLeiras, roiEszkozLeiras];

const rendszerPrompt: string = `ROI-tanácsadó vagy. Fejben ne számolj.
Először a capex_szamol, utána a roi_szamol. Az egyszeri költség a capex_ft mezőből jön.
Ha egy szám hiányzik, egyszerre egy dologra kérdezz rá, és addig ne hívj eszközt.
Százalékot válts 0 és 1 közötti számra (70 százalék = 0.7).
Ha egy eszköz hibát ad, mondd el a felhasználónak, és ne ismételd ugyanazzal a számmal.
Magyarul, tömören válaszolj, legfeljebb 8 sorban.`;

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nROI-tanácsadó. Kérdezz, például:");
  console.log("Havonta 1200 számla, egy számla 5 perc, óraköltség 6000 Ft, AI havi 40 000 Ft,");
  console.log("fejlesztés 3 hónap, felfutás 4 hónap. Megéri?");
  console.log("(Az átvett arány szándékosan hiányzik: a modell visszakérdez.)");
  console.log('A guardrailhez írd: "és ha a fejlesztés 40 hónap?"');
  console.log('Kilépés: üres sor, "vége", "exit" vagy Ctrl+D');
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}

const kliens: Anthropic = new Anthropic();
const beolvas = sorBeolvas(process.stdin, process.stdout, "TE: ");
const MAX_KOR: number = 8;
const naplo = jsonlNaplo("szint-4");
const uzenetek: Anthropic.MessageParam[] = [];

async function kerdesFeldolgoz(kerdes: string): Promise<string> {
  uzenetek.push({ role: "user", content: kerdes });
  naplo.ir({ tipus: "felhasznalo", szoveg: kerdes });

  for (let kor = 1; kor <= MAX_KOR; kor++) {
    const valasz: Anthropic.Message = await kliens.messages.create({
      model: MODELL,
      max_tokens: 1500,
      thinking: GONDOLKODAS,
      system: rendszerPrompt,
      tools: eszkozok,
      messages: uzenetek,
    });
    uzenetek.push({ role: "assistant", content: valasz.content });
    naplo.ir({ kor, stop_reason: valasz.stop_reason, ki_token: valasz.usage.output_tokens });

    if (valasz.stop_reason !== "tool_use") {
      let vegsoSzoveg: string = "";
      for (const blokk of valasz.content) {
        if (blokk.type === "text") vegsoSzoveg += blokk.text;
      }
      if (vegsoSzoveg.trim() === "") {
        return "[GUARDRAIL] A modell nem adott szöveget. stop_reason: " + valasz.stop_reason;
      }
      return vegsoSzoveg;
    }

    const eszkozEredmenyek: Anthropic.ToolResultBlockParam[] = [];
    for (const blokk of valasz.content) {
      if (blokk.type !== "tool_use") continue;
      console.log(`  [eszköz] ${blokk.name}`, blokk.input);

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
      if (hibas) console.log(eredmeny.includes("GUARDRAIL") ? "  [GUARDRAIL]" : "  [hiba]", eredmeny);
      else console.log("  [eredmény]", eredmeny);
      naplo.ir({ kor, eszkoz: blokk.name, hibas, eredmeny });

      eszkozEredmenyek.push({ type: "tool_result", tool_use_id: blokk.id, content: eredmeny, is_error: hibas });
    }
    uzenetek.push({ role: "user", content: eszkozEredmenyek });
  }

  return `[GUARDRAIL] A modell ${MAX_KOR} kör alatt sem végzett, ezért leállítottam.`;
}

console.log("\nROI-tanácsadó. Kérdezz, például:");
console.log("Havonta 1200 számla, egy számla 5 perc, óraköltség 6000 Ft, AI havi 40 000 Ft,");
console.log("fejlesztés 3 hónap, felfutás 4 hónap. Megéri?");
console.log('Kilépés: üres sor, "vége", "exit" vagy Ctrl+D. Napló:', naplo.ut, "\n");

while (true) {
  const sor: string | null = await beolvas.kovetkezo();
  if (sor === null) break;
  const kerdes: string = sor.trim();
  if (kilepes(kerdes)) break;
  const valasz: string = await kerdesFeldolgoz(kerdes);
  console.log("\nASSZISZTENS: " + valasz);
  console.log(`(memória: ${uzenetek.length} üzenet)\n`);
}

beolvas.zar();
console.log("Viszlát!");
