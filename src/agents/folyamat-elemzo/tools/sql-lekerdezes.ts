import { tool } from "ai";
import { z } from "zod";
import { olvasoPool } from "../../../db/kapcsolat.ts";

// SQL: a lekérdezést a modell írja. Három védelem van egymás mögött:
//   1. csak egyetlen SELECT vagy WITH utasítás mehet tovább
//   2. READ ONLY tranzakcióban fut, 5 másodperces időkorláttal
//   3. külön adatbázis-felhasználó, amelynek csak SELECT joga van
export const MAX_SOR = 50;

export async function sqlFuttatas(sql: string) {
  const utasitas = sql.trim().replace(/;\s*$/, "");
  if (!/^(select|with)\b/i.test(utasitas) || utasitas.includes(";")) {
    throw new Error("GUARDRAIL: egyetlen SELECT utasítás futhat, pontosvessző nélkül. Nem futott le.");
  }

  const kliens = await olvasoPool().connect();
  try {
    await kliens.query("BEGIN READ ONLY");
    // A kurzor miatt a MAX_SOR fölötti sorokat el sem kérjük az adatbázistól.
    await kliens.query(`DECLARE eredmeny CURSOR FOR ${utasitas}`);
    const { rows } = await kliens.query(`FETCH ${MAX_SOR + 1} FROM eredmeny`);
    return { sql: utasitas, sorok: rows.slice(0, MAX_SOR) as Record<string, unknown>[], levagva: rows.length > MAX_SOR };
  } finally {
    await kliens.query("ROLLBACK").catch(() => {});
    kliens.release();
  }
}

export const sql_lekerdezes = tool({
  description: `Egy PostgreSQL SELECT futtatása a felmérés adatain, csak olvasásra. Legfeljebb ${MAX_SOR} sor jön vissza.`,
  inputSchema: z.object({
    cel: z.string().describe("Egy mondatban: mire ad választ a lekérdezés."),
    sql: z.string().describe("Egyetlen SELECT utasítás, pontosvessző nélkül, beszédes oszlopnevekkel."),
  }),
  execute: ({ sql }) => sqlFuttatas(sql),
});
