import type { sql_lekerdezes } from "../../../agents/folyamat-elemzo/tools/sql-lekerdezes.ts";
import { Allapotok, type EszkozPart } from "../kozos.tsx";
import { Eredmeny } from "./eredmeny.tsx";
import { Toltes } from "./toltes.tsx";

export function SqlLekerdezes({ part }: { part: EszkozPart<typeof sql_lekerdezes> }) {
  return <Allapotok part={part} toltes={<Toltes cel={part.input?.cel} sql={part.input?.sql} />} eredmeny={(adat) => <Eredmeny adat={adat} />} />;
}
