// Egy sor JSON minden lépésről. A naplo/ mappa a .gitignore-ban van.

import { appendFileSync, mkdirSync } from "node:fs";

export function jsonlNaplo(nev: string): { ut: string; ir: (esemeny: Record<string, unknown>) => void } {
  mkdirSync("naplo", { recursive: true });
  const ut: string = `naplo/${new Date().toISOString().replace(/[:.]/g, "-")}_${nev}.jsonl`;
  const ir = (esemeny: Record<string, unknown>): void => {
    appendFileSync(ut, JSON.stringify({ ido: new Date().toISOString(), ...esemeny }) + "\n");
  };
  return { ut, ir };
}
