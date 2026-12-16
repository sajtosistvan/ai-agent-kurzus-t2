import { useState } from "react";
import { feltetelekSema, type Feltetelek } from "../../../kalkulator/roi.ts";
import type { Dontes } from "./index.tsx";

type SzamMezo = Exclude<keyof Feltetelek, "folyamat">;

const MEZOK: { nev: SzamMezo; cimke: string; egyseg: string; lepes?: number }[] = [
  { nev: "havi_darab", cimke: "Havi darabszám", egyseg: "db" },
  { nev: "perc", cimke: "Idő darabonként", egyseg: "perc", lepes: 0.5 },
  { nev: "ora_koltseg_ft", cimke: "Óraköltség", egyseg: "Ft" },
  { nev: "automatizalhato_arany", cimke: "Automatizálható arány", egyseg: "0–1", lepes: 0.05 },
  { nev: "fejlesztes_honap", cimke: "Fejlesztés hossza", egyseg: "hónap" },
  { nev: "fejlesztes_havi_ft", cimke: "Fejlesztés havi költsége", egyseg: "Ft" },
  { nev: "felfutas_honap", cimke: "Felfutás", egyseg: "hónap" },
  { nev: "uzemeltetes_havi_ft", cimke: "Havi üzemeltetés", egyseg: "Ft" },
];

export function Urlap({ kezdo, dontes }: { kezdo: Feltetelek; dontes: (dontes: Dontes) => void }) {
  const [ertekek, setErtekek] = useState(kezdo);
  // Ugyanaz a séma ellenőriz itt, mint a szerveren.
  const ellenorzes = feltetelekSema.safeParse(ertekek);
  const hibak = new Map(ellenorzes.error?.issues.map((h) => [h.path[0], h.message]));

  return (
    <form
      className="kartya urlap"
      onSubmit={(e) => {
        e.preventDefault();
        if (ellenorzes.success) dontes({ jovahagyva: true, feltetelek: ellenorzes.data });
      }}
    >
      <h3>Feltevések: {ertekek.folyamat}</h3>
      <div className="mezok">
        {MEZOK.map(({ nev, cimke, egyseg, lepes }) => (
          <label key={nev}>
            {cimke} <small>({egyseg})</small>
            <input
              type="number"
              step={lepes ?? "any"}
              value={Number.isNaN(ertekek[nev]) ? "" : ertekek[nev]}
              onChange={(e) => setErtekek({ ...ertekek, [nev]: e.target.valueAsNumber })}
              aria-invalid={hibak.has(nev)}
            />
            {hibak.has(nev) && <small className="mezohiba">{hibak.get(nev)}</small>}
          </label>
        ))}
      </div>
      <div className="gombok">
        <button disabled={!ellenorzes.success}>Jóváhagyom, számolj</button>
        <button type="button" className="halk" onClick={() => dontes({ jovahagyva: false, feltetelek: kezdo })}>Elvetem</button>
      </div>
    </form>
  );
}
