import type { InferToolOutput } from "ai";
import type { folyamatok_listaja } from "../../../agents/folyamat-elemzo/tools/folyamatok-listaja.ts";
import { ft, szazalek } from "../kozos.tsx";
export function Eredmeny({ adat }: { adat: InferToolOutput<typeof folyamatok_listaja> }) {
  const legnagyobb = Math.max(...adat.folyamatok.map((f) => f.havi_koltseg_ft), 1);
  return (
    <table>
      <thead>
        <tr><th>Folyamat</th><th>Havi db</th><th>Automatizálható</th><th>Havi költség</th></tr>
      </thead>
      <tbody>
        {adat.folyamatok.map((f) => (
          <tr key={f.id}>
            <td>{f.nev}<small>{f.terulet}, {f.folyamatgazda}</small></td>
            <td className="szam">{f.havi_darab}</td>
            <td className="szam">{szazalek(f.automatizalhato_arany)}</td>
            <td className="szam">
              {ft(f.havi_koltseg_ft)}
              <span className="sav"><i style={{ width: szazalek(f.havi_koltseg_ft / legnagyobb) }} /></span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
