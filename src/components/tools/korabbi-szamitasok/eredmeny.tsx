import type { InferToolOutput } from "ai";
import type { korabbi_szamitasok } from "../../../agents/roi-szamolo/tools/korabbi-szamitasok.ts";
import { ft } from "../kozos.tsx";
export function Eredmeny({ adat }: { adat: InferToolOutput<typeof korabbi_szamitasok> }) {
  if (adat.szamitasok.length === 0) return <p className="halvany">Még nincs elmentett számítás.</p>;
  return (
    <table>
      <thead><tr><th>Folyamat</th><th>CAPEX</th><th>Megtérülés</th><th>12 havi ROI</th></tr></thead>
      <tbody>
        {adat.szamitasok.map((s) => (
          <tr key={s.id}>
            <td>{s.folyamat}<small>{new Date(s.letrehozva).toLocaleString("hu-HU")}</small></td>
            <td className="szam">{ft(s.capex_ft)}</td>
            <td className="szam">{s.megterules_honap === null ? "nincs" : `${s.megterules_honap}. hónap`}</td>
            <td className="szam">{s.roi_12_havi_szazalek}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
