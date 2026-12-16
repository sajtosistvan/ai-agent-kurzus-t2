import type { InferUITools, ToolUIPart } from "ai";
import type { orchestrator } from "../agents/orchestrator/agent.ts";
import { FolyamatReszletei } from "./tools/folyamat-reszletei/index.tsx";
import { FolyamatokListaja } from "./tools/folyamatok-listaja/index.tsx";
import { KorabbiSzamitasok } from "./tools/korabbi-szamitasok/index.tsx";
import { RoiSzamitas } from "./tools/roi-szamitas/index.tsx";
import { SqlLekerdezes } from "./tools/sql-lekerdezes/index.tsx";

type Eszkozok = InferUITools<typeof orchestrator.tools>;
type SzakertoPart = ToolUIPart<Pick<Eszkozok, "folyamat_elemzo" | "roi_szamolo">>;

// Egy szakértő munkája: a belső eszközhívásai menet közben, streamelve jelennek meg.
export function SzakertoKartya({ nev, part }: { nev: string; part: SzakertoPart }) {
  const kesz = part.state === "output-available" && !part.preliminary;
  const uzenet = part.state === "output-available" ? part.output : undefined;

  return (
    <section className="szakerto">
      <div className="szakerto-fej">
        <span className={kesz || part.state === "output-error" ? "pont" : "pont el"} />
        <b>{nev}</b>
        <span className="halvany">{part.input?.feladat}</span>
      </div>
      {part.state === "output-error" && <div className="hiba">{part.errorText}</div>}

      {uzenet?.parts.map((p, i) => {
        switch (p.type) {
          case "tool-folyamatok_listaja":
            return <FolyamatokListaja key={i} part={p} />;
          case "tool-folyamat_reszletei":
            return <FolyamatReszletei key={i} part={p} />;
          case "tool-sql_lekerdezes":
            return <SqlLekerdezes key={i} part={p} />;
          case "tool-roi_szamitas":
            return <RoiSzamitas key={i} part={p} />;
          case "tool-korabbi_szamitasok":
            return <KorabbiSzamitasok key={i} part={p} />;
          default:
            return null; // a szakértő összefoglalóját az orchestrator mondja el
        }
      })}
    </section>
  );
}
