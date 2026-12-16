import type { ColumnType, Generated } from "kysely";
import type { Feltetelek, RoiEredmeny } from "../kalkulator/roi.ts";

// A táblák TypeScript-típusai. A Kysely ezekből ellenőrzi a lekérdezéseket fordításkor.
export type Adatbazis = {
  munkakorok: { id: Generated<number>; nev: string; letszam_fte: number; ora_koltseg_ft: number };
  folyamatok: { id: Generated<number>; nev: string; terulet: string; havi_darab: number; folyamatgazda: string };
  folyamat_lepesek: {
    id: Generated<number>;
    folyamat_id: number;
    sorrend: number;
    nev: string;
    munkakor_id: number;
    perc: number;
    automatizalhato_arany: number;
  };
  // Nézet: folyamatonként összesíti a lépéseket.
  folyamat_osszesito: {
    id: number;
    nev: string;
    terulet: string;
    folyamatgazda: string;
    havi_darab: number;
    perc: number;
    ora_koltseg_ft: number;
    automatizalhato_arany: number;
    havi_koltseg_ft: number;
  };
  roi_szamitasok: {
    id: Generated<number>;
    folyamat: string;
    feltetelek: ColumnType<Feltetelek, string, never>;
    eredmeny: ColumnType<RoiEredmeny, string, never>;
    letrehozva: Generated<Date>;
  };
  kikuldott_riportok: {
    id: Generated<number>;
    hivas_id: string;
    szamitas_id: number;
    cimzett: string;
    targy: string;
    szoveg: string;
    allapot: "folyamatban" | "elkuldve" | "csak mentve" | "hiba";
    letrehozva: Generated<Date>;
  };
};
