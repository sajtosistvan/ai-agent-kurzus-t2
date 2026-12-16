import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Ezek befolyásolják, hogyan viselkednek az agentek. Ha bármelyik változik, új eval kell.
export const FIGYELT = ["src/agents", "src/kalkulator", "evals/esetek.ts"];

export function ujjlenyomat(gyoker: string): string {
  const fajlok = globSync(["src/agents/**/*.ts", "src/kalkulator/**/*.ts", "evals/esetek.ts"], { cwd: gyoker })
    .filter((f) => !f.endsWith(".test.ts"))
    .sort();
  const hash = createHash("sha256");
  for (const f of fajlok) hash.update(f).update("\0").update(readFileSync(join(gyoker, f))).update("\0");
  return hash.digest("hex").slice(0, 16);
}
