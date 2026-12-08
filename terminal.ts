// Segédfüggvény: kiír egy feliratot, és beolvas egy sort a terminálból.
// Ez csak vízvezeték, az agenthez nincs köze.

import { createInterface } from "node:readline";

const sorok = createInterface({ input: process.stdin })[Symbol.asyncIterator]();

export async function beker(felirat: string): Promise<string> {
  process.stdout.write(felirat);
  const sor = await sorok.next();
  return sor.done ? "" : sor.value.trim();
}
