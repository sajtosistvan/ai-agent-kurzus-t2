import { z } from "zod";

// A megtérülés számítása. Tiszta függvény: ugyanarra a bemenetre mindig ugyanazt adja, modellhívás nincs benne.

// A feltevések sémája. Ugyanezt használja az űrlap, a modell és a számítás, ezért a korlátok egy helyen élnek.
export const feltetelekSema = z.object({
  folyamat: z.string().min(1).describe("A folyamat neve."),
  havi_darab: z.number().positive().describe("Havi darabszám."),
  perc: z.number().positive().describe("Egy darab átfutó munkaideje percben."),
  ora_koltseg_ft: z.number().positive().describe("Teljes óraköltség forintban."),
  automatizalhato_arany: z.number().min(0).max(1).describe("0 és 1 között. 70 százalék = 0.7."),
  fejlesztes_honap: z
    .number()
    .int()
    .min(1)
    .max(24, { error: "A fejlesztés legfeljebb 24 hónap lehet." })
    .describe("A fejlesztés hossza hónapban, 1 és 24 között."),
  fejlesztes_havi_ft: z.number().positive().describe("A fejlesztés havi költsége forintban."),
  felfutas_honap: z.number().int().min(0).max(24).describe("Ennyi hónap alatt éri el a teljes hatást."),
  uzemeltetes_havi_ft: z.number().min(0).describe("Havi üzemeltetési költség (OPEX) forintban."),
});
export type Feltetelek = z.infer<typeof feltetelekSema>;

export type RoiEredmeny = {
  capex_ft: number;
  havi_netto_haszon_ft: number; // teljes hatásnál
  megterules_honap: number | null; // a projekt indulásától; null, ha 10 éven belül nem térül meg
  roi_12_havi_szazalek: number;
  halmozott: { honap: number; ft: number }[]; // a grafikon adatsora
  levezetes: string[];
};

const ft = (n: number) => `${Math.round(n).toLocaleString("hu-HU")} Ft`;

export function roiSzamitas(bemenet: Feltetelek): RoiEredmeny {
  const f = feltetelekSema.parse(bemenet);

  // 1. AS IS: mennyibe kerül a folyamat ma
  const maiOra = (f.havi_darab * f.perc) / 60;
  const maiKoltseg = maiOra * f.ora_koltseg_ft;

  // 2. TO BE: mennyit takarít meg teljes hatásnál
  const megtakaritas = maiKoltseg * f.automatizalhato_arany;
  const nettoHaszon = megtakaritas - f.uzemeltetes_havi_ft;

  // 3. CAPEX: a bevezetés egyszeri költsége
  const capex = f.fejlesztes_honap * f.fejlesztes_havi_ft;

  // 4. Hónapról hónapra: fejlesztés alatt nincs haszon, utána lineárisan fut fel a hatás
  function haviEredmeny(honap: number): number {
    const uzemHonap = honap - f.fejlesztes_honap;
    if (uzemHonap <= 0) return 0;
    const hatas = f.felfutas_honap === 0 ? 1 : Math.min(1, uzemHonap / f.felfutas_honap);
    return megtakaritas * hatas - f.uzemeltetes_havi_ft;
  }

  const halmozott = [{ honap: 0, ft: -capex }];
  let megterules: number | null = null;
  for (let honap = 1; honap <= 120; honap++) {
    const osszeg = halmozott[honap - 1]!.ft + haviEredmeny(honap);
    halmozott.push({ honap, ft: osszeg });
    if (megterules === null && osszeg >= 0) megterules = honap;
  }

  const elsoEv = halmozott[12]!.ft; // már levonva belőle a CAPEX
  const roi12 = Math.round((elsoEv / capex) * 100);

  return {
    capex_ft: Math.round(capex),
    havi_netto_haszon_ft: Math.round(nettoHaszon),
    megterules_honap: megterules,
    roi_12_havi_szazalek: roi12,
    halmozott: halmozott.slice(0, Math.min(121, Math.max(25, (megterules ?? 24) + 7))).map((h) => ({ ...h, ft: Math.round(h.ft) })),
    levezetes: [
      `AS IS: ${f.havi_darab} db × ${f.perc} perc = ${Math.round(maiOra * 10) / 10} óra/hó, × ${ft(f.ora_koltseg_ft)} = ${ft(maiKoltseg)}/hó`,
      `Megtakarítás teljes hatásnál: ${Math.round(f.automatizalhato_arany * 100)}% = ${ft(megtakaritas)}/hó`,
      `Havi nettó haszon: ${ft(megtakaritas)} − ${ft(f.uzemeltetes_havi_ft)} OPEX = ${ft(nettoHaszon)}/hó`,
      `CAPEX: ${f.fejlesztes_honap} hónap × ${ft(f.fejlesztes_havi_ft)} = ${ft(capex)}`,
      megterules === null ? "Megtérülés: 10 éven belül nincs" : `Megtérülés: a ${megterules}. hónapban, a projekt indulásától`,
      `12 havi ROI: ${ft(elsoEv)} / ${ft(capex)} = ${roi12}%`,
    ],
  };
}
