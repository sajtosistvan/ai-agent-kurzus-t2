import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import type { Adatbazis } from "./tipusok.ts";

// A Postgres a numeric és a bigint értéket szövegként adja vissza. Itt számmá alakítjuk.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);
pg.types.setTypeParser(pg.types.builtins.INT8, Number);

export const OLVASO_FELHASZNALO = "roi_olvaso";

function kotelezo(nev: string): string {
  const ertek = process.env[nev];
  if (!ertek) throw new Error(`Hiányzó környezeti változó: ${nev}. Minta: .env.example`);
  return ertek;
}

// 1. Írható kapcsolat, Kysely query builderrel. A saját kódunk használja, típusosan.
let iro: Kysely<Adatbazis> | undefined;
export function db(): Kysely<Adatbazis> {
  iro ??= new Kysely<Adatbazis>({
    dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: kotelezo("DATABASE_URL"), max: 5 }) }),
  });
  return iro;
}

// 2. Csak olvasó kapcsolat. A modell által írt SQL ezen fut, külön adatbázis-felhasználóval.
let olvaso: pg.Pool | undefined;
export function olvasoPool(): pg.Pool {
  if (!olvaso) {
    const url = new URL(kotelezo("DATABASE_URL"));
    url.username = OLVASO_FELHASZNALO;
    url.password = kotelezo("OLVASO_JELSZO");
    olvaso = new pg.Pool({ connectionString: url.toString(), max: 3, statement_timeout: 5_000 });
  }
  return olvaso;
}

export async function kapcsolatokLezarasa(): Promise<void> {
  await iro?.destroy();
  await olvaso?.end();
  iro = undefined;
  olvaso = undefined;
}
