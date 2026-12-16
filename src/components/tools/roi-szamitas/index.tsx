import type { roi_szamitas } from "../../../agents/roi-szamolo/tools/roi-szamitas.ts";
import { Allapotok, type EszkozPart } from "../kozos.tsx";
import { Eredmeny } from "./eredmeny.tsx";
import { Toltes } from "./toltes.tsx";

export function RoiSzamitas({ part }: { part: EszkozPart<typeof roi_szamitas> }) {
  return <Allapotok part={part} toltes={<Toltes />} eredmeny={(adat) => <Eredmeny adat={adat} />} />;
}
