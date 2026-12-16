import type { InferToolOutput } from "ai";
import type { riport_kuldese } from "../../../agents/orchestrator/tools/riport-kuldese.ts";

export function Eredmeny({ adat }: { adat: InferToolOutput<typeof riport_kuldese> }) {
  return (
    <div className="kartya">
      {adat.allapot === "elkuldve" ? (
        <b>✓ A riport kiment: {adat.cimzett}</b>
      ) : (
        <>
          <b>A riport elmentve, levél nem ment ki</b>
          <small>Nincs beállítva levélküldés (SMTP_URL).</small>
        </>
      )}
    </div>
  );
}
