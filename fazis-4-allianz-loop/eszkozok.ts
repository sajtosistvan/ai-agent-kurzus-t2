// ESZKÖZÖK: a leírás, amit a modell lát, és a függvény, ami a mi gépünkön fut.
// A számolás a repo gyökerének kalkulátorában van. Itt nem másoljuk a képletet.

import type Anthropic from "@anthropic-ai/sdk";
import { capexSzamol } from "../capex-kalkulator.ts";
import { roiSzamol, type Metrika, type RoiBemenet } from "../roi-kalkulator.ts";

function szamMezo(leiras: string) {
  return {
    type: ["number", "null"],
    description: leiras + " Ha a felhasználó nem adta meg, null legyen, ne becsüld meg.",
  };
}

export const eszkozok: Anthropic.Tool[] = [
  {
    name: "capex_szamol",
    description: "Kiszámolja egy agent bevezetésének egyszeri költségét (CAPEX) a fejlesztés hosszából. Fejben ne számolj.",
    input_schema: {
      type: "object",
      properties: {
        fejlesztes_honap: szamMezo("Hány hónapig tart a fejlesztés."),
      },
      required: ["fejlesztes_honap"],
    },
  },
  {
    name: "roi_szamol",
    description:
      "Kiszámol EGY hard ROI mutatót egy folyamat automatizálásához. Ha több mutató kell, hívd meg többször. Fejben ne számolj.",
    input_schema: {
      type: "object",
      properties: {
        metrika: {
          type: "string",
          enum: ["megterules_ido", "roi_12_havi", "netto_haszon"],
          description:
            "KAPCSOLÓ. megterules_ido = hány hónap alatt térül meg, roi_12_havi = az első 12 hónap megtérülése százalékban, netto_haszon = havi nettó haszon forintban, teljes hatásnál.",
        },
        ora_koltseg_ft: szamMezo("A munkatárs teljes óraköltsége forintban."),
        perc_per_tranzakcio: szamMezo("Egy tranzakcióra jutó idő percben."),
        tranzakcio_per_ho: szamMezo("Havi tranzakciószám."),
        atvett_arany: szamMezo("Az agent által átvett munka aránya, 0 és 1 között."),
        ai_koltseg_per_ho_ft: szamMezo("Az AI-használat havi költsége forintban."),
        egyszeri_koltseg_ft: szamMezo("A bevezetés egyszeri költsége forintban (CAPEX): a capex_szamol eredményének capex_ft mezője."),
        fejlesztes_honap: szamMezo("Hány hónapig tart a fejlesztés az éles indulásig."),
        felfutas_honap: szamMezo("Az éles indulás után hány hónap alatt éri el a teljes hatást."),
      },
      required: [
        "metrika",
        "ora_koltseg_ft",
        "perc_per_tranzakcio",
        "tranzakcio_per_ho",
        "atvett_arany",
        "ai_koltseg_per_ho_ft",
        "egyszeri_koltseg_ft",
        "fejlesztes_honap",
        "felfutas_honap",
      ],
    },
  },
];

// EGYSÉGES KIMENET: amit a modell visszakap, és hogy hiba volt-e.
export type Kimenet = { ok: boolean; [mezo: string]: unknown };

function objektum(bemenet: unknown): Record<string, unknown> {
  if (bemenet && typeof bemenet === "object" && !Array.isArray(bemenet)) return bemenet as Record<string, unknown>;
  return {};
}

// Szöveget nem értelmezünk számként: a "3" és a 70 (százalék) nem válik csendben számmá.
function szamVagyNull(ertek: unknown): number | null {
  if (typeof ertek === "number" && Number.isFinite(ertek)) return ertek;
  return null;
}

function futtat(nev: string, bemenet: unknown): Kimenet {
  const obj = objektum(bemenet);
  if (nev === "capex_szamol") return capexSzamol(szamVagyNull(obj.fejlesztes_honap));
  if (nev === "roi_szamol") {
    const be: RoiBemenet = {
      metrika: obj.metrika as Metrika,
      ora_koltseg_ft: szamVagyNull(obj.ora_koltseg_ft),
      perc_per_tranzakcio: szamVagyNull(obj.perc_per_tranzakcio),
      tranzakcio_per_ho: szamVagyNull(obj.tranzakcio_per_ho),
      atvett_arany: szamVagyNull(obj.atvett_arany),
      ai_koltseg_per_ho_ft: szamVagyNull(obj.ai_koltseg_per_ho_ft),
      egyszeri_koltseg_ft: szamVagyNull(obj.egyszeri_koltseg_ft),
      fejlesztes_honap: szamVagyNull(obj.fejlesztes_honap),
      felfutas_honap: szamVagyNull(obj.felfutas_honap),
    };
    return roiSzamol(be);
  }
  return { ok: false, hiba: `Nincs ilyen eszköz: ${nev}` };
}

// A CIKLUS EZT HÍVJA. Sosem dob kivételt: a hibát is eredményként adja vissza a modellnek.
export function eszkozFuttat(nev: string, bemenet: unknown): Kimenet {
  try {
    return futtat(nev, bemenet);
  } catch (e) {
    return { ok: false, hiba: `Az eszköz hibára futott: ${(e as Error).message}` };
  }
}
