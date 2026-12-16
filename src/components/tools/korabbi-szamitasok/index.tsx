import type { korabbi_szamitasok } from "../../../agents/roi-szamolo/tools/korabbi-szamitasok.ts";
import { Allapotok, type EszkozPart } from "../kozos.tsx";
import { Eredmeny } from "./eredmeny.tsx";
import { Toltes } from "./toltes.tsx";

export function KorabbiSzamitasok({ part }: { part: EszkozPart<typeof korabbi_szamitasok> }) {
  return <Allapotok part={part} toltes={<Toltes />} eredmeny={(adat) => <Eredmeny adat={adat} />} />;
}
