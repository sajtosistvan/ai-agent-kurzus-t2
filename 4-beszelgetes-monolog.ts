//
// >>> BELSŐ MONOLÓG VÁLTOZAT <<<  Ez a 4-beszelgetes.ts másolata.
// A memória és a guardrail ugyanaz, minden modellhívás előtt megjelenik a belső monológ.
// Indítás:  pnpm szint4:monolog
// Kilépés: üres sor vagy "vége"

import Anthropic from "@anthropic-ai/sdk";
import { capexEszkoz, capexEszkozLeiras, roiEszkoz, roiEszkozLeiras } from "./kalkulator-eszkozok.ts";
import { jsonlNaplo } from "./jsonl-naplo.ts";
import { kilepes, sorBeolvas } from "./sor-beolvas.ts";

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
Először a capex_szamol, utána a roi_szamol. Az egyszeri költség a capex_ft mezőből jön.
Ha egy szám hiányzik, egyszerre egy dologra kérdezz rá, és addig ne hívj eszközt.
Százalékot válts 0 és 1 közötti számra (70 százalék = 0.7).
Ha egy eszköz hibát ad, mondd el a felhasználónak, és ne ismételd ugyanazzal a számmal.
Magyarul, tömören válaszolj, legfeljebb 8 sorban.`;

if (!process.env.ANTHROPIC_API_KEY) {
  console.log("\nROI-tanácsadó, belső monológgal.");
  console.log('Kilépés: üres sor, "vége", "exit" vagy Ctrl+D');
  console.log("\nNincs API-kulcs. Másold le a .env.example fájlt .env néven, és írd be a kulcsodat.");
  process.exit(1);
}

const kliens: Anthropic = new Anthropic();
const beolvas = sorBeolvas(process.stdin, process.stdout, "TE: ");
const MAX_KOR: number = 8;
const naplo = jsonlNaplo("szint-4-monolog");
const uzenetek: Anthropic.MessageParam[] = [];

async function kerdesFeldolgoz(kerdes: string): Promise<string> {
  uzenetek.push({ role: "user", content: kerdes });

  for (let kor = 1; kor <= MAX_KOR; kor++) {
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
    naplo.ir({ kor, stop_reason: valasz.stop_reason, gondolkodas_token: valasz.usage.output_tokens_details?.thinking_tokens ?? 0 });

    if (valasz.stop_reason !== "tool_use") {
      let vegsoSzoveg: string = "";
      for (const blokk of valasz.content) if (blokk.type === "text") vegsoSzoveg += blokk.text;
      if (vegsoSzoveg.trim() === "" || valasz.stop_reason === "max_tokens") {
        return "[GUARDRAIL] A válasz üres vagy max_tokens miatt félbeszakadt. stop_reason: " + valasz.stop_reason;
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
      eszkozEredmenyek.push({ type: "tool_result", tool_use_id: blokk.id, content: eredmeny, is_error: hibas });
    }
    uzenetek.push({ role: "user", content: eszkozEredmenyek });
  }
  return `[GUARDRAIL] A modell ${MAX_KOR} kör alatt sem végzett, ezért leállítottam.`;
}

console.log("\nROI-tanácsadó, belső monológgal. Napló:", naplo.ut);
console.log('Kilépés: üres sor, "vége", "exit" vagy Ctrl+D\n');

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
