// A CAPEX KALKULÁTOR: a legegyszerűbb eszköz. Sima függvény, nincs benne AI.
//
// CAPEX: a bevezetés egyszeri költsége. Itt egyetlen szorzás:
//   fejlesztés hossza hónapban  ×  a fejlesztés havi költsége
//
// A havi költség be van égetve a kódba, a hónapok számát a felhasználó adja meg.

// Beégetett érték: ennyibe kerül egy hónap fejlesztés. Írd át a saját csapatod számára.
export const HAVI_FEJLESZTESI_KOLTSEG_FT = 800_000;

export type CapexEredmeny =
  | { ok: true; capex_ft: number; levezetes: string }
  | { ok: false; hiba: string };

const ft = (n: number) => Math.round(n).toLocaleString("hu-HU") + " Ft";

export function capexSzamol(fejlesztes_honap: number | null): CapexEredmeny {
  // ELLENŐRZÉS: megvan a hónapszám, és értelmes?
  if (typeof fejlesztes_honap !== "number" || !Number.isFinite(fejlesztes_honap)) {
    return { ok: false, hiba: "Hiányzó adat: fejlesztes_honap" };
  }
  if (fejlesztes_honap <= 0) {
    return { ok: false, hiba: "A fejlesztes_honap pozitív szám legyen." };
  }

  // SZÁMOLÁS
  const capex = fejlesztes_honap * HAVI_FEJLESZTESI_KOLTSEG_FT;

  return {
    ok: true,
    capex_ft: capex,
    levezetes: `CAPEX: ${fejlesztes_honap} hónap × ${ft(HAVI_FEJLESZTESI_KOLTSEG_FT)} = ${ft(capex)}`,
  };
}
