import { ft, szazalek } from "../kozos.tsx";
import type { Dontes } from "./index.tsx";

export function Eredmeny({ adat: { jovahagyva, feltetelek: f } }: { adat: Dontes }) {
  if (!jovahagyva) return <div className="kartya halvany">Elvetett feltevések: {f.folyamat}</div>;
  return (
    <div className="kartya">
      <b>✓ Jóváhagyott feltevések: {f.folyamat}</b>
      <small>
        {f.havi_darab} db/hó, {f.perc} perc, {ft(f.ora_koltseg_ft)}/óra, {szazalek(f.automatizalhato_arany)} automatizálható,{" "}
        {f.fejlesztes_honap} hónap fejlesztés, {f.felfutas_honap} hónap felfutás, {ft(f.uzemeltetes_havi_ft)}/hó üzemeltetés
      </small>
    </div>
  );
}
