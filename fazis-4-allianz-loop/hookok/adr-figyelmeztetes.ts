// PRE-COMMIT FIGYELMEZTETÉS. Nagy staged diffnél kiír egy WARNING sort.
// Sosem dob hibát és sosem ad nem-nulla kilépési kódot: a commit létrejön.

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// Sor = hozzáadott + törölt sor a staged diffben. Fájl = hány útvonal változik.
export const NAGY_DIFF_SOR = 80;
export const NAGY_DIFF_FAJL = 8;

export type DiffSor = { hozzaadott: number; torolt: number; fajl: string };
export type DiffMeret = { sor: number; fajl: number };

function szam(mezo: string | undefined): number {
  if (mezo === undefined || mezo === "-") return 0;
  const n = Number(mezo);
  return Number.isFinite(n) ? n : 0;
}

// A `git diff --cached --numstat` kimenete: hozzaadott, törölt, útvonal, tabbal elválasztva.
export function numstatBont(szoveg: string): DiffSor[] {
  const sorok: DiffSor[] = [];
  for (const sor of szoveg.split("\n")) {
    if (sor === "") continue;
    const [hozza, torol, fajl] = sor.split("\t");
    if (fajl === undefined || fajl === "") continue;
    sorok.push({ hozzaadott: szam(hozza), torolt: szam(torol), fajl });
  }
  return sorok;
}

export function diffMeret(sorok: DiffSor[]): DiffMeret {
  return {
    sor: sorok.reduce((osszeg, sor) => osszeg + sor.hozzaadott + sor.torolt, 0),
    fajl: sorok.length,
  };
}

export function adrFigyelmeztetes(meret: DiffMeret): string | null {
  if (meret.sor < NAGY_DIFF_SOR && meret.fajl < NAGY_DIFF_FAJL) return null;
  return `WARNING: a commit diffje nagy (${meret.sor} sor, ${meret.fajl} fájl). Architekturális döntés esetén ADR kellhet: fazis-4-allianz-loop/docs/adr/INDEX.md. A commit létrejön.`;
}

export function main(): number {
  let szoveg = "";
  try {
    szoveg = execFileSync("git", ["diff", "--cached", "--numstat"], { encoding: "utf8" });
  } catch {
    return 0;
  }
  const uzenet = adrFigyelmeztetes(diffMeret(numstatBont(szoveg)));
  if (uzenet) console.error(uzenet);
  return 0;
}

const inditott = process.argv[1];
if (inditott && import.meta.url === pathToFileURL(inditott).href) {
  process.exit(main());
}
