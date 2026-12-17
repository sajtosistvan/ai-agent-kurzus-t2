// A KÉT ESZKÖZ A VERCEL AI SDK-VAL: capex_szamol és roi_szamol.
//
// A kézzel írt párja a ../kalkulator-eszkozok.ts. Ott három dolgot írtunk meg kézzel:
//   az eszköz JSON-sémáját, a bemenet ellenőrzését, és a guardrailt (kivétel dobásával).
// Itt mindhármat egy zod séma adja: a keret ebből készít leírást a modellnek,
// és a hívás előtt ezzel ellenőrzi a bemenetet.
//
// A képlet itt sem változik: a gyökér két kalkulátorát hívjuk. Olvasd felülről lefelé.

import { tool } from "ai";
import { z } from "zod";
import { capexSzamol } from "../capex-kalkulator.ts";
import { roiSzamol } from "../roi-kalkulator.ts";
import { MAX_FEJLESZTES_HONAP } from "../kalkulator-eszkozok.ts";

// GUARDRAIL: a szabály a sémában él. A hibás bemenet el sem jut a számolásig,
// a modell pedig ezt a magyar üzenetet kapja vissza (a keret angol hibaszövegébe csomagolva), és javíthat.
// a kézi változatban ez a fejlesztesGuardrail függvény volt, throw-val (kalkulator-eszkozok.ts)
const tulHosszu = { error: `GUARDRAIL: a fejlesztés legfeljebb ${MAX_FEJLESZTES_HONAP} hónap lehet. Nem számoltam.` };
const rosszArany = { error: "GUARDRAIL: az atvett_arany 0 és 1 között legyen (70 százalék = 0.7). Nem számoltam." };

const capex_szamol = tool({
  description: "Kiszámolja a bevezetés egyszeri költségét (CAPEX) a fejlesztés hónapjaiból. Fejben ne számolj.",
  inputSchema: z.object({
    fejlesztes_honap: z
      .number()
      .min(1, { error: "GUARDRAIL: a fejlesztés legalább 1 hónap legyen. Nem számoltam." })
      .max(MAX_FEJLESZTES_HONAP, tulHosszu)
      .describe("Hány hónapig tart a fejlesztés. Ha a felhasználó nem mondta, ne hívd az eszközt: kérdezz rá."),
  }),
  // A kalkulátor nem dob kivételt: az { ok: false, hiba } is sima eredményként megy vissza, nem hibaként.
  execute: ({ fejlesztes_honap }) => capexSzamol(fejlesztes_honap),
});

const roi_szamol = tool({
  description:
    "Kiszámol egy hard ROI mutatót. Előbb a capex_szamol adja az egyszeri költséget, azt írd az egyszeri_koltseg_ft mezőbe. Fejben ne számolj.",
  // A számok lehetnek null értékűek: ha a felhasználó nem adta meg, a kalkulátor megnevezi, mi hiányzik.
  inputSchema: z.object({
    metrika: z
      .enum(["megterules_ido", "roi_12_havi", "netto_haszon"])
      .describe("megterules_ido = hány hónap alatt térül meg, roi_12_havi = az első 12 hónap százaléka, netto_haszon = havi nettó haszon forintban."),
    ora_koltseg_ft: z.number().nullable().describe("A munkatárs teljes óraköltsége forintban."),
    perc_per_tranzakcio: z.number().nullable().describe("Egy tranzakció ideje percben."),
    tranzakcio_per_ho: z.number().nullable().describe("Havi tranzakciószám."),
    atvett_arany: z.number().gt(0, rosszArany).max(1, rosszArany).nullable().describe("Átvett munka aránya, 0 és 1 között. 70 százalék = 0.7."),
    ai_koltseg_per_ho_ft: z.number().nullable().describe("Az AI havi költsége forintban."),
    egyszeri_koltseg_ft: z.number().nullable().describe("CAPEX forintban: a capex_szamol capex_ft mezője."),
    fejlesztes_honap: z.number().max(MAX_FEJLESZTES_HONAP, tulHosszu).nullable().describe("Fejlesztés hossza hónapban."),
    felfutas_honap: z.number().nullable().describe("Felfutás hossza hónapban az éles indulás után."),
  }),
  execute: (bemenet) => roiSzamol(bemenet),
});

// a kézi változatban a ciklus if-else ága választott a névből (3-agent-loop.ts), itt a kulcs az eszköz neve
export const eszkozok = { capex_szamol, roi_szamol };
