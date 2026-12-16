import { db } from "../db/kapcsolat.ts";

const ft = (n: number) => `${Math.round(n).toLocaleString("hu-HU")} Ft`;

// A riport törzse az elmentett számításból készül, modell nélkül. Az előnézet és a levél is ezt használja.
export async function riportTorzs(szamitasId: number): Promise<string | null> {
  const sz = await db().selectFrom("roi_szamitasok").selectAll().where("id", "=", szamitasId).executeTakeFirst();
  if (!sz) return null;
  const { feltetelek: f, eredmeny: e } = sz;
  return `ROI-RIPORT: ${sz.folyamat}
Számítás azonosítója: ${sz.id}, készült: ${sz.letrehozva.toLocaleDateString("hu-HU", { timeZone: "Europe/Budapest" })}

EREDMÉNY
Megtérülés: ${e.megterules_honap === null ? "10 éven belül nincs" : `a ${e.megterules_honap}. hónapban`}
12 havi ROI: ${e.roi_12_havi_szazalek}%
Egyszeri költség (CAPEX): ${ft(e.capex_ft)}
Havi nettó haszon teljes hatásnál: ${ft(e.havi_netto_haszon_ft)}

JÓVÁHAGYOTT FELTEVÉSEK
${f.havi_darab} db/hó, ${f.perc} perc darabonként, ${ft(f.ora_koltseg_ft)}/óra
Automatizálható arány: ${Math.round(f.automatizalhato_arany * 100)}%
Fejlesztés: ${f.fejlesztes_honap} hónap, havi ${ft(f.fejlesztes_havi_ft)}
Felfutás: ${f.felfutas_honap} hónap
Üzemeltetés: ${ft(f.uzemeltetes_havi_ft)}/hó

LEVEZETÉS
${e.levezetes.map((sor) => `- ${sor}`).join("\n")}`;
}

export const levelSzoveg = (kisero: string, torzs: string) => `${kisero}\n\n${torzs}`;
