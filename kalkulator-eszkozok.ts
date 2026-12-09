// Az eszköz határa: a modell JSON-t kér, a mi kódunk a kész kalkulátort hívja.
// A képlet a capex-kalkulator.ts és a roi-kalkulator.ts fájlban van. Itt nincs új számolás.
// Hiba esetén a függvény kivételt dob, a ciklus ezt is_error-ral küldi vissza a modellnek.

import type Anthropic from "@anthropic-ai/sdk";
import { capexSzamol } from "./capex-kalkulator.ts";
import { roiSzamol, type Metrika, type RoiBemenet } from "./roi-kalkulator.ts";

// GUARDRAIL: ennél hosszabb fejlesztést a kód elutasít, még a kalkulátor előtt.
export const MAX_FEJLESZTES_HONAP: number = 24;

function fejlesztesGuardrail(honap: number | null): void {
  if (honap !== null && honap > MAX_FEJLESZTES_HONAP) {
    throw new Error(
      `GUARDRAIL: a fejlesztés legfeljebb ${MAX_FEJLESZTES_HONAP} hónap lehet, ${honap} hónap jött. Nem számoltam.`,
    );
  }
}

function objektum(bemenet: unknown): Record<string, unknown> {
  if (bemenet && typeof bemenet === "object" && !Array.isArray(bemenet)) {
    return bemenet as Record<string, unknown>;
  }
  throw new Error("Az eszköz bemenete objektum legyen.");
}

function szamVagyNull(obj: Record<string, unknown>, mezo: string): number | null {
  const ertek: unknown = obj[mezo];
  if (ertek === undefined || ertek === null) return null;
  if (typeof ertek !== "number" || !Number.isFinite(ertek)) {
    throw new Error(`A ${mezo} mező szám legyen.`);
  }
  return ertek;
}

export const capexEszkozLeiras: Anthropic.Tool = {
  name: "capex_szamol",
  description: "Kiszámolja a bevezetés egyszeri költségét (CAPEX) a fejlesztés hónapjaiból. Fejben ne számolj.",
  input_schema: {
    type: "object",
    properties: {
      fejlesztes_honap: {
        type: "number",
        description: "Hány hónapig tart a fejlesztés. Ha a felhasználó nem mondta, ne hívd az eszközt: kérdezz rá.",
      },
    },
    required: ["fejlesztes_honap"],
  },
};

export function capexEszkoz(bemenet: unknown): string {
  const obj: Record<string, unknown> = objektum(bemenet);
  const honap: number | null = szamVagyNull(obj, "fejlesztes_honap");
  fejlesztesGuardrail(honap);
  const eredmeny = capexSzamol(honap);
  if (!eredmeny.ok) throw new Error(eredmeny.hiba);
  return JSON.stringify(eredmeny);
}

export const roiEszkozLeiras: Anthropic.Tool = {
  name: "roi_szamol",
  description:
    "Kiszámol egy hard ROI mutatót. Előbb a capex_szamol adja az egyszeri költséget, azt írd az egyszeri_koltseg_ft mezőbe. Fejben ne számolj.",
  input_schema: {
    type: "object",
    properties: {
      metrika: {
        type: "string",
        enum: ["megterules_ido", "roi_12_havi", "netto_haszon"],
        description:
          "megterules_ido = hány hónap alatt térül meg, roi_12_havi = az első 12 hónap százaléka, netto_haszon = havi nettó haszon forintban.",
      },
      ora_koltseg_ft: { type: "number", description: "A munkatárs teljes óraköltsége forintban." },
      perc_per_tranzakcio: { type: "number", description: "Egy tranzakció ideje percben." },
      tranzakcio_per_ho: { type: "number", description: "Havi tranzakciószám." },
      atvett_arany: { type: "number", description: "Átvett munka aránya, 0 és 1 között. 70 százalék = 0.7." },
      ai_koltseg_per_ho_ft: { type: "number", description: "Az AI havi költsége forintban." },
      egyszeri_koltseg_ft: { type: "number", description: "CAPEX forintban: a capex_szamol capex_ft mezője." },
      fejlesztes_honap: { type: "number", description: "Fejlesztés hossza hónapban." },
      felfutas_honap: { type: "number", description: "Felfutás hossza hónapban az éles indulás után." },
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
};

export function roiEszkoz(bemenet: unknown): string {
  const obj: Record<string, unknown> = objektum(bemenet);
  const arany: number | null = szamVagyNull(obj, "atvett_arany");
  if (arany !== null && (arany <= 0 || arany > 1)) {
    throw new Error(`GUARDRAIL: az atvett_arany 0 és 1 között legyen (70 százalék = 0.7), ${arany} jött. Nem számoltam.`);
  }
  const honap: number | null = szamVagyNull(obj, "fejlesztes_honap");
  fejlesztesGuardrail(honap);
  const be: RoiBemenet = {
    metrika: obj.metrika as Metrika,
    ora_koltseg_ft: szamVagyNull(obj, "ora_koltseg_ft"),
    perc_per_tranzakcio: szamVagyNull(obj, "perc_per_tranzakcio"),
    tranzakcio_per_ho: szamVagyNull(obj, "tranzakcio_per_ho"),
    atvett_arany: arany,
    ai_koltseg_per_ho_ft: szamVagyNull(obj, "ai_koltseg_per_ho_ft"),
    egyszeri_koltseg_ft: szamVagyNull(obj, "egyszeri_koltseg_ft"),
    fejlesztes_honap: honap,
    felfutas_honap: szamVagyNull(obj, "felfutas_honap"),
  };
  const eredmeny = roiSzamol(be);
  if (!eredmeny.ok) throw new Error(eredmeny.hiba);
  return JSON.stringify(eredmeny);
}

// A riport-hívás válaszának feldolgozása. Az 5. szint és a fazis-4-agent-loop/riport.ts is innen veszi.
export type SzovegBlokk = { type: string; text?: string };

// Csak a text blokkok. A thinking blokk (üres szöveggel is) nem összefoglaló.
export function riportSzoveg(blokkok: readonly SzovegBlokk[]): string {
  return blokkok
    .filter((b) => b.type === "text" && typeof b.text === "string")
    .map((b) => (b.text ?? "").trim())
    .filter((sor) => sor !== "")
    .join("\n\n");
}

// Üres vagy max_tokens miatt félbeszakadt riport: a ciklus ezt írja ki, és a hívás ettől még lefutott.
export function riportFigyelmeztetes(be: { stopReason: string | null; szoveg: string }): string | null {
  const ures: boolean = be.szoveg.trim() === "";
  const levagva: boolean = be.stopReason === "max_tokens";
  if (ures && levagva) {
    return "[GUARDRAIL] A riport üres: a hívás max_tokens miatt állt meg, szövegblokk nem érkezett. A gondolkodás elfogyaszthatta a keretet.";
  }
  if (ures) return "[GUARDRAIL] A riport-agent nem adott szöveget.";
  if (levagva) return "[GUARDRAIL] A riport max_tokens miatt félbeszakadt, a szöveg hiányos lehet.";
  return null;
}
