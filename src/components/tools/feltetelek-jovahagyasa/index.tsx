import type { InferToolOutput } from "ai";
import type { feltetelek_jovahagyasa } from "../../../agents/orchestrator/tools/feltetelek-jovahagyasa.ts";
import type { Feltetelek } from "../../../kalkulator/roi.ts";
import type { EszkozPart } from "../kozos.tsx";
import { Eredmeny } from "./eredmeny.tsx";
import { Toltes } from "./toltes.tsx";
import { Urlap } from "./urlap.tsx";

export type Dontes = InferToolOutput<typeof feltetelek_jovahagyasa>;

// Frontend tool: a szerver nem futtatja le, az eredményét a felhasználó döntése adja.
export function FeltetelekJovahagyasa({ part, dontes }: {
  part: EszkozPart<typeof feltetelek_jovahagyasa>;
  dontes: (dontes: Dontes) => void;
}) {
  if (part.state === "output-error") return <div className="hiba">{part.errorText}</div>;
  if (part.state === "output-available" && part.output) return <Eredmeny adat={part.output} />;
  if (part.state === "input-available") return <Urlap kezdo={part.input as Feltetelek} dontes={dontes} />;
  return <Toltes />;
}
