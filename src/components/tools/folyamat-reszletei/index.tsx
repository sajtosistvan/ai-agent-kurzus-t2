import type { folyamat_reszletei } from "../../../agents/folyamat-elemzo/tools/folyamat-reszletei.ts";
import { Allapotok, type EszkozPart } from "../kozos.tsx";
import { Eredmeny } from "./eredmeny.tsx";
import { Toltes } from "./toltes.tsx";

export function FolyamatReszletei({ part }: { part: EszkozPart<typeof folyamat_reszletei> }) {
  return <Allapotok part={part} toltes={<Toltes nev={part.input?.nev} />} eredmeny={(adat) => <Eredmeny adat={adat} />} />;
}
