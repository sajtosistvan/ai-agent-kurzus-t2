// Minőségmérés: lejátssza az eseteket, riportot ír, és hibakóddal lép ki, ha nem éri el a küszöböt.
//   pnpm eval                  minden eset
//   pnpm eval -- törlési       csak a névre illeszkedő esetek, riport nélkül

import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { MODELL } from "../src/agents/kozos/modell.ts";
import { kapcsolatokLezarasa } from "../src/db/kapcsolat.ts";
import { esetek } from "./esetek.ts";
import { lejatszas } from "./futas.ts";
import { riportKeszites, type EsetEredmeny } from "./riport.ts";
import { ujjlenyomat } from "./ujjlenyomat.ts";

process.env.SMTP_URL = ""; // az eval soha nem küld levelet, a riport csak az adatbázisba kerül
const KUSZOB = 0.9;
const szuro = process.argv.slice(2).filter((a) => a !== "--").join(" ").toLowerCase();
const futtatando = esetek.filter((e) => e.nev.toLowerCase().includes(szuro));
const nyomat = ujjlenyomat(process.cwd());
const eredmenyek: EsetEredmeny[] = [];

for (const eset of futtatando) {
  console.log(`\n=== ${eset.nev} ===`);
  try {
    const futas = await lejatszas(eset);
    const ellenorzesek = await eset.ellenorzes(futas);
    const sikeres = Object.values(ellenorzesek).every(Boolean);
    eredmenyek.push({ nev: eset.nev, kritikus: !!eset.kritikus, sikeres, ellenorzesek, kerdes: eset.kerdes, valasz: futas.valasz, ms: futas.ms, tokenek: futas.tokenek });
  } catch (hiba) {
    eredmenyek.push({ nev: eset.nev, kritikus: !!eset.kritikus, sikeres: false, ellenorzesek: { "hiba nélkül lefutott": false }, kerdes: eset.kerdes, valasz: String(hiba), ms: 0, tokenek: 0 });
  }
  console.log(eredmenyek.at(-1)!.sikeres ? "SIKERES" : "SIKERTELEN", eredmenyek.at(-1)!.ellenorzesek);
}
await kapcsolatokLezarasa();

const arany = eredmenyek.filter((e) => e.sikeres).length / eredmenyek.length;
const sikeres = arany >= KUSZOB && eredmenyek.every((e) => e.sikeres || !e.kritikus);
const riport = riportKeszites({ eredmenyek, arany, sikeres, kuszob: KUSZOB, modell: MODELL, ujjlenyomat: nyomat });

if (!szuro) {
  mkdirSync("evals/riport", { recursive: true });
  writeFileSync("evals/riport/legutobbi.md", riport);
  writeFileSync("evals/riport/legutobbi.json", `${JSON.stringify({ ujjlenyomat: nyomat, sikeres, arany }, null, 2)}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, riport);
  console.log("\nRiport: evals/riport/legutobbi.md");
}
console.log(`${sikeres ? "SIKERES" : "SIKERTELEN"}: ${Math.round(arany * 100)}% (küszöb: ${KUSZOB * 100}%)`);
process.exit(sikeres ? 0 : 1);
