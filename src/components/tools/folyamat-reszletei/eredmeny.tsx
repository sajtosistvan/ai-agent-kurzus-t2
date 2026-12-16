import type { InferToolOutput } from "ai";
import type { folyamat_reszletei } from "../../../agents/folyamat-elemzo/tools/folyamat-reszletei.ts";
import { ft, szazalek } from "../kozos.tsx";
export function Eredmeny({ adat: { folyamat, lepesek } }: { adat: InferToolOutput<typeof folyamat_reszletei> }) {
  return (
    <>
      <h3>{folyamat.nev}</h3>
      <div className="mutatok">
        <div><small>Havi darab</small>{folyamat.havi_darab}</div>
        <div><small>Idő</small>{folyamat.perc} perc</div>
        <div><small>Óraköltség</small>{ft(folyamat.ora_koltseg_ft)}</div>
        <div><small>Automatizálható</small>{szazalek(folyamat.automatizalhato_arany)}</div>
        <div><small>Havi költség</small>{ft(folyamat.havi_koltseg_ft)}</div>
      </div>
      <ol className="lepesek">
        {lepesek.map((l) => (
          <li key={l.sorrend} style={{ flexGrow: l.perc }}>
            <b>{l.nev}</b>
            <small>{l.munkakor}, {l.perc} perc, {ft(l.havi_koltseg_ft)}/hó</small>
            <span className="sav"><i style={{ width: szazalek(l.automatizalhato_arany) }} /></span>
            <small>{szazalek(l.automatizalhato_arany)} automatizálható</small>
          </li>
        ))}
      </ol>
    </>
  );
}
