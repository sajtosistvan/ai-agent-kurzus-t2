import { sql, type Kysely } from "kysely";
import type { Migration } from "kysely/migration";

// A migrációk névsorban futnak le, mindegyik egyszer. Lefutott migrációt nem írunk át, újat veszünk fel.
export const migraciok: Record<string, Migration> = {
  "001_folyamatfelmeres": {
    async up(db: Kysely<any>) {
      await sql`
        CREATE TABLE munkakorok (
          id serial PRIMARY KEY,
          nev text NOT NULL UNIQUE,
          letszam_fte numeric NOT NULL CHECK (letszam_fte > 0),
          ora_koltseg_ft integer NOT NULL CHECK (ora_koltseg_ft > 0)
        )`.execute(db);
      await sql`
        CREATE TABLE folyamatok (
          id serial PRIMARY KEY,
          nev text NOT NULL UNIQUE,
          terulet text NOT NULL,
          havi_darab integer NOT NULL CHECK (havi_darab > 0),
          folyamatgazda text NOT NULL
        )`.execute(db);
      await sql`
        CREATE TABLE folyamat_lepesek (
          id serial PRIMARY KEY,
          folyamat_id integer NOT NULL REFERENCES folyamatok(id),
          sorrend integer NOT NULL,
          nev text NOT NULL,
          munkakor_id integer NOT NULL REFERENCES munkakorok(id),
          perc numeric NOT NULL CHECK (perc > 0),
          automatizalhato_arany numeric NOT NULL CHECK (automatizalhato_arany BETWEEN 0 AND 1),
          UNIQUE (folyamat_id, sorrend)
        )`.execute(db);

      // Az óraköltség a percekkel, az automatizálható arány a költséggel súlyozott átlag.
      await sql`
        CREATE VIEW folyamat_osszesito AS
        SELECT f.id, f.nev, f.terulet, f.folyamatgazda, f.havi_darab,
               sum(l.perc) AS perc,
               round(sum(l.perc * m.ora_koltseg_ft) / sum(l.perc)) AS ora_koltseg_ft,
               round(sum(l.perc * m.ora_koltseg_ft * l.automatizalhato_arany) / sum(l.perc * m.ora_koltseg_ft), 3) AS automatizalhato_arany,
               round(f.havi_darab * sum(l.perc * m.ora_koltseg_ft) / 60) AS havi_koltseg_ft
        FROM folyamatok f
        JOIN folyamat_lepesek l ON l.folyamat_id = f.id
        JOIN munkakorok m ON m.id = l.munkakor_id
        GROUP BY f.id`.execute(db);
    },
  },

  "002_roi_szamitasok": {
    async up(db: Kysely<any>) {
      await sql`
        CREATE TABLE roi_szamitasok (
          id serial PRIMARY KEY,
          folyamat text NOT NULL,
          feltetelek jsonb NOT NULL,
          eredmeny jsonb NOT NULL,
          letrehozva timestamptz NOT NULL DEFAULT now()
        )`.execute(db);
    },
  },

  "003_kikuldott_riportok": {
    async up(db: Kysely<any>) {
      // A hivas_id egyedi: ugyanaz a jóváhagyott hívás kétszer nem küldhet levelet.
      await sql`
        CREATE TABLE kikuldott_riportok (
          id serial PRIMARY KEY,
          hivas_id text NOT NULL UNIQUE,
          szamitas_id integer NOT NULL REFERENCES roi_szamitasok(id),
          cimzett text NOT NULL,
          targy text NOT NULL,
          szoveg text NOT NULL,
          allapot text NOT NULL,
          letrehozva timestamptz NOT NULL DEFAULT now()
        )`.execute(db);
    },
  },
};
