import { tool } from "ai";
import { z } from "zod";
import { db } from "../../../db/kapcsolat.ts";

// QUERY BUILDER, két összekapcsolt táblával. A lépések havi költségét az adatbázis számolja.
export const folyamat_reszletei = tool({
  description: "Egy folyamat mai állapota (AS IS): összesített számok és lépések, munkakörrel, idővel, költséggel.",
  inputSchema: z.object({ nev: z.string().min(2).describe("A folyamat neve vagy annak egy része, például 'számlák'.") }),
  execute: async ({ nev }) => {
    const talalatok = await db().selectFrom("folyamat_osszesito").selectAll().where("nev", "ilike", `%${nev}%`).execute();
    const [folyamat] = talalatok;
    if (!folyamat || talalatok.length > 1) {
      const nevek = await db().selectFrom("folyamatok").select("nev").orderBy("nev").execute();
      throw new Error(
        `${talalatok.length ? "Több folyamat is illik" : "Nincs ilyen folyamat"}: "${nev}". Választható: ${nevek.map((f) => f.nev).join(", ")}`,
      );
    }

    const lepesek = await db()
      .selectFrom("folyamat_lepesek as l")
      .innerJoin("munkakorok as m", "m.id", "l.munkakor_id")
      .innerJoin("folyamatok as f", "f.id", "l.folyamat_id")
      .where("l.folyamat_id", "=", folyamat.id)
      .orderBy("l.sorrend")
      .select(["l.sorrend", "l.nev", "m.nev as munkakor", "l.perc", "l.automatizalhato_arany"])
      .select((eb) =>
        eb.fn<number>("round", [eb(eb(eb("f.havi_darab", "*", eb.ref("l.perc")), "*", eb.ref("m.ora_koltseg_ft")), "/", 60)]).as("havi_koltseg_ft"),
      )
      .execute();
    return { folyamat, lepesek };
  },
});
