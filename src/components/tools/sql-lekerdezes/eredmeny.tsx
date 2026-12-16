import type { InferToolOutput } from "ai";
import type { sql_lekerdezes } from "../../../agents/folyamat-elemzo/tools/sql-lekerdezes.ts";

export function Eredmeny({ adat }: { adat: InferToolOutput<typeof sql_lekerdezes> }) {
  const oszlopok = Object.keys(adat.sorok[0] ?? {});
  return (
    <>
      <details>
        <summary>Lefuttatott SQL</summary>
        <pre>{adat.sql}</pre>
      </details>
      {adat.sorok.length === 0 ? (
        <p className="halvany">Nincs találat.</p>
      ) : (
        <table>
          <thead><tr>{oszlopok.map((o) => <th key={o}>{o}</th>)}</tr></thead>
          <tbody>
            {adat.sorok.map((sor, i) => (
              <tr key={i}>
                {oszlopok.map((o) => {
                  const ertek = sor[o];
                  return typeof ertek === "number" ? (
                    <td key={o} className="szam">{ertek.toLocaleString("hu-HU")}</td>
                  ) : (
                    <td key={o}>{typeof ertek === "object" ? JSON.stringify(ertek) : String(ertek)}</td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {adat.levagva && <p className="halvany">Csak az első {adat.sorok.length} sor látszik.</p>}
    </>
  );
}
