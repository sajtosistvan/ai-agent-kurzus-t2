import { afterAll, describe, expect, test } from "vitest";
import { db, kapcsolatokLezarasa, olvasoPool } from "../../../db/kapcsolat.ts";
import { MAX_SOR, sqlFuttatas } from "./sql-lekerdezes.ts";

async function lepesekSzama() {
  return (await db().selectFrom("folyamat_lepesek").select("id").execute()).length;
}

// Valódi adatbázis kell hozzá: docker compose up -d && pnpm db:setup
describe.skipIf(!process.env.DATABASE_URL)("sqlFuttatas", () => {
  afterAll(kapcsolatokLezarasa);

  test("a SELECT lefut, és számokat ad vissza", async () => {
    const { sorok } = await sqlFuttatas("SELECT sum(letszam_fte) AS fte FROM munkakorok");
    expect(sorok).toEqual([{ fte: 10 }]);
  });

  test.each([
    "DELETE FROM folyamatok",
    "DROP TABLE folyamatok",
    "SELECT 1; DELETE FROM folyamatok",
    "COMMIT",
  ])("nem SELECT, ezért el sem jut az adatbázisig: %s", async (sql) => {
    await expect(sqlFuttatas(sql)).rejects.toThrow(/GUARDRAIL/);
  });

  test("a WITH mögé rejtett törlést az adatbázis utasítja el", async () => {
    const elotte = await lepesekSzama();
    await expect(sqlFuttatas("WITH t AS (DELETE FROM folyamat_lepesek RETURNING id) SELECT * FROM t")).rejects.toThrow();
    expect(await lepesekSzama()).toBe(elotte);
  });

  test("a csak olvasó felhasználónak nincs írási joga", async () => {
    await expect(olvasoPool().query("UPDATE munkakorok SET ora_koltseg_ft = 1")).rejects.toThrow(/permission denied/);
  });

  test("a sok sort levágja, és ezt jelzi", async () => {
    const eredmeny = await sqlFuttatas("SELECT generate_series(1, 1000) AS n");
    expect(eredmeny.sorok).toHaveLength(MAX_SOR);
    expect(eredmeny.levagva).toBe(true);
  });
});
