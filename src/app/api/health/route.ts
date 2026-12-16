import { sql } from "kysely";
import { db } from "../../../db/kapcsolat.ts";

export const dynamic = "force-dynamic";

// A kiadás utáni ellenőrzés ezt hívja: él-e az alkalmazás és az adatbázis.
export async function GET() {
  const verzio = process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) ?? "helyi";
  try {
    const { rows } = await sql<{ db: number }>`SELECT count(*)::int AS db FROM folyamatok`.execute(db());
    return Response.json({ ok: true, verzio, folyamatok: rows[0]?.db });
  } catch (hiba) {
    console.error("[health] adatbázishiba:", hiba);
    return Response.json({ ok: false, verzio }, { status: 503 });
  }
}
