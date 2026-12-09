// ADATOK: amit a ciklus kívülről kap. Nincs benne számolás és nincs benne modellhívás.
//
// A minta-kérdés a 2/c fázis órai esete: minden szám megvan, így egy futásban
// látszik a teljes lánc (capex, aztán ROI, aztán riport).
// A megállási számok és az árak demó-értékek.

export const MODELL = process.env.MODELL || "claude-haiku-5-5";

export const MAX_KOR = 8; // hányszor hívhatjuk a kalkulátor-modellt egy felhasználói üzenetre
export const IDOKORLAT_MS = 60_000; // egy felhasználói üzenet modellciklusa, a gondolkodási idő nélkül
export const KOLTSEGKERET_FT = 40; // becsült költség egy futásra (demó)

// Csak a demóhoz. Az aktuális árfolyamra és árlistára cseréld, mielőtt számolsz vele.
export const USD_FT = 330;
// Árak USD / millió token.
export const AR = { be: 1, ki: 5 };

export function hivasKoltsegFt(beToken: number, kiToken: number): number {
  return ((beToken * AR.be + kiToken * AR.ki) / 1e6) * USD_FT;
}

export const peldakerdes = `Könyvelőiroda vagyunk. Havonta 1200 bejövő számlát rögzítünk kézzel, egy számla 5 perc.
A könyvelő teljes óraköltsége 6000 Ft. Az agent a munka 70 százalékát tudná átvenni.
Az AI-használat havi 40 000 Ft lenne.
A fejlesztés 3 hónap, utána 4 hónap alatt éri el a teljes hatást. Megéri?`;
