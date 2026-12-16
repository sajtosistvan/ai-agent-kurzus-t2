import type { Kysely } from "kysely";
import type { Adatbazis } from "./tipusok.ts";

// A folyamatfelmérés kiinduló adatai (kitalált cég).

const munkakorok = [
  { nev: "Asszisztens", letszam_fte: 2, ora_koltseg_ft: 4_000 },
  { nev: "Könyvelő", letszam_fte: 5, ora_koltseg_ft: 6_000 },
  { nev: "Bérszámfejtő", letszam_fte: 1.5, ora_koltseg_ft: 6_500 },
  { nev: "Vezető könyvelő", letszam_fte: 1, ora_koltseg_ft: 9_500 },
  { nev: "Adótanácsadó", letszam_fte: 0.5, ora_koltseg_ft: 12_000 },
];

type Lepes = [nev: string, munkakor: string, perc: number, automatizalhatoArany: number];

const folyamatok: { nev: string; terulet: string; havi_darab: number; folyamatgazda: string; lepesek: Lepes[] }[] = [
  {
    nev: "Bejövő számlák rögzítése",
    terulet: "könyvelés",
    havi_darab: 1200,
    folyamatgazda: "Kerekes Nóra",
    lepesek: [
      ["Számla átvétele és csatolása", "Könyvelő", 0.5, 1],
      ["Adatok rögzítése", "Könyvelő", 2.5, 0.9],
      ["Egyeztetés a szerződéssel", "Könyvelő", 1, 0.6],
      ["Kontírozás jóváhagyása", "Könyvelő", 0.5, 0],
      ["Iktatás", "Könyvelő", 0.5, 0.3],
    ],
  },
  {
    nev: "Banki kivonatok egyeztetése",
    terulet: "könyvelés",
    havi_darab: 240,
    folyamatgazda: "Kerekes Nóra",
    lepesek: [
      ["Kivonat betöltése", "Könyvelő", 2, 1],
      ["Tételek párosítása", "Könyvelő", 7, 0.8],
      ["Eltérések tisztázása", "Könyvelő", 3, 0.2],
    ],
  },
  {
    nev: "Bérszámfejtés",
    terulet: "bér",
    havi_darab: 350,
    folyamatgazda: "Somogyi Péter",
    lepesek: [
      ["Jelenléti adatok bekérése", "Asszisztens", 3, 0.8],
      ["Számfejtés", "Bérszámfejtő", 9, 0.5],
      ["Ellenőrzés", "Vezető könyvelő", 3, 0.2],
    ],
  },
  {
    nev: "ÁFA-bevallás készítése",
    terulet: "adó",
    havi_darab: 90,
    folyamatgazda: "Halmos Judit",
    lepesek: [
      ["Hiányzó bizonylatok bekérése", "Asszisztens", 10, 0.8],
      ["Bevallás összeállítása", "Könyvelő", 25, 0.5],
      ["Ellenőrzés és beküldés", "Vezető könyvelő", 10, 0.1],
    ],
  },
  {
    nev: "Ügyfélkérdések megválaszolása",
    terulet: "ügyfélkapcsolat",
    havi_darab: 600,
    folyamatgazda: "Bodnár Lili",
    lepesek: [
      ["Kérdés besorolása", "Asszisztens", 2, 0.9],
      ["Adatok kikeresése", "Könyvelő", 4, 0.7],
      ["Válasz megírása", "Könyvelő", 2, 0.5],
    ],
  },
  {
    nev: "Új ügyfél felvétele",
    terulet: "ügyfélkapcsolat",
    havi_darab: 6,
    folyamatgazda: "Bodnár Lili",
    lepesek: [
      ["Dokumentumok bekérése", "Asszisztens", 60, 0.7],
      ["Nyitó adatok rögzítése", "Könyvelő", 60, 0.6],
      ["Adózási helyzet átnézése", "Adótanácsadó", 60, 0.1],
    ],
  },
];

export async function mintaadatBetoltese(db: Kysely<Adatbazis>): Promise<boolean> {
  const van = await db.selectFrom("folyamatok").select("id").limit(1).executeTakeFirst();
  if (van) return false;

  await db.transaction().execute(async (trx) => {
    const beszurt = await trx.insertInto("munkakorok").values(munkakorok).returning(["id", "nev"]).execute();
    const munkakorId = new Map(beszurt.map((m) => [m.nev, m.id]));

    for (const { lepesek, ...folyamat } of folyamatok) {
      const { id } = await trx.insertInto("folyamatok").values(folyamat).returning("id").executeTakeFirstOrThrow();
      await trx
        .insertInto("folyamat_lepesek")
        .values(
          lepesek.map(([nev, munkakor, perc, automatizalhato_arany], i) => ({
            folyamat_id: id,
            sorrend: i + 1,
            nev,
            munkakor_id: munkakorId.get(munkakor)!,
            perc,
            automatizalhato_arany,
          })),
        )
        .execute();
    }
  });
  return true;
}
