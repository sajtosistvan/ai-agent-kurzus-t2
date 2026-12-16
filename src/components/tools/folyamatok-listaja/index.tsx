import type { folyamatok_listaja } from "../../../agents/folyamat-elemzo/tools/folyamatok-listaja.ts";
import { Allapotok, type EszkozPart } from "../kozos.tsx";
import { Eredmeny } from "./eredmeny.tsx";
import { Toltes } from "./toltes.tsx";

export function FolyamatokListaja({ part }: { part: EszkozPart<typeof folyamatok_listaja> }) {
  return <Allapotok part={part} toltes={<Toltes />} eredmeny={(adat) => <Eredmeny adat={adat} />} />;
}
