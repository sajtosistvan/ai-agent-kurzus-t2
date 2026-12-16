import type { InferToolOutput } from "ai";
import type { roi_szamitas } from "../../../agents/roi-szamolo/tools/roi-szamitas.ts";
import { ft } from "../kozos.tsx";
import { Grafikon } from "./grafikon.tsx";
export function Eredmeny({ adat: { feltetelek, eredmeny } }: { adat: InferToolOutput<typeof roi_szamitas> }) {
  return (
    <>
      <h3>{feltetelek.folyamat}</h3>
      <div className="mutatok">
        <div className="kiemelt">
          <small>Megtérülés</small>
          {eredmeny.megterules_honap === null ? "nincs" : `${eredmeny.megterules_honap}. hónap`}
        </div>
        <div><small>12 havi ROI</small>{eredmeny.roi_12_havi_szazalek}%</div>
        <div><small>CAPEX</small>{ft(eredmeny.capex_ft)}</div>
        <div><small>Havi nettó haszon</small>{ft(eredmeny.havi_netto_haszon_ft)}</div>
      </div>
      <Grafikon adatsor={eredmeny.halmozott} megterules={eredmeny.megterules_honap} />
      <details>
        <summary>Levezetés</summary>
        <ol>{eredmeny.levezetes.map((sor) => <li key={sor}>{sor}</li>)}</ol>
      </details>
    </>
  );
}
