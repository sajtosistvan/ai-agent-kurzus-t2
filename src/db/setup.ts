// Az adatbázis előkészítése: migrációk, csak olvasó felhasználó, mintaadat.
// Többször is futtatható, a már kész lépéseket kihagyja.   pnpm db:setup

import { sql } from "kysely";
import { Migrator } from "kysely/migration";
import { db, kapcsolatokLezarasa, OLVASO_FELHASZNALO } from "./kapcsolat.ts";
import { migraciok } from "./migraciok.ts";
import { mintaadatBetoltese } from "./mintaadat.ts";

const jelszo = process.env.OLVASO_JELSZO;
if (!jelszo) throw new Error("Hiányzó környezeti változó: OLVASO_JELSZO. Minta: .env.example");

// 1. Migrációk
const migrator = new Migrator({ db: db(), provider: { getMigrations: async () => migraciok } });
const { error, results } = await migrator.migrateToLatest();
for (const r of results ?? []) console.log(`[db] migráció ${r.migrationName}: ${r.status}`);
if (error) throw error;

// 2. Csak olvasó felhasználó: ezen a kapcsolaton fut a modell által írt SQL.
const letezik = await sql`SELECT 1 FROM pg_roles WHERE rolname = ${OLVASO_FELHASZNALO}`.execute(db());
const olvaso = sql.id(OLVASO_FELHASZNALO);
await sql`${sql.raw(letezik.rows.length ? "ALTER" : "CREATE")} ROLE ${olvaso} LOGIN PASSWORD ${sql.lit(jelszo)}`.execute(db());
await sql`GRANT USAGE ON SCHEMA public TO ${olvaso}`.execute(db());
await sql`GRANT SELECT ON munkakorok, folyamatok, folyamat_lepesek, folyamat_osszesito, roi_szamitasok TO ${olvaso}`.execute(db());
console.log(`[db] csak olvasó felhasználó: ${OLVASO_FELHASZNALO}`);

// 3. Mintaadat, ha még üres az adatbázis
console.log((await mintaadatBetoltese(db())) ? "[db] mintaadat betöltve" : "[db] a mintaadat már megvan");

await kapcsolatokLezarasa();
