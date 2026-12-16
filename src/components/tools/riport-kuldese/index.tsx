import type { riport_kuldese } from "../../../agents/orchestrator/tools/riport-kuldese.ts";
import type { EszkozPart } from "../kozos.tsx";
import { Eredmeny } from "./eredmeny.tsx";
import { Jovahagyas } from "./jovahagyas.tsx";
import { Toltes } from "./toltes.tsx";

type Part = EszkozPart<typeof riport_kuldese> & { approval?: { id: string; approved?: boolean; reason?: string; isAutomatic?: boolean } };

// Human in the loop: a küldés csak a felhasználó igenje után fut le a szerveren.
export function RiportKuldese({ part, dontes }: { part: Part; dontes: (dontes: { id: string; approved: boolean; reason?: string }) => void }) {
  const { state, approval, input } = part;
  if (state === "approval-requested" && approval && !approval.isAutomatic) {
    return <Jovahagyas level={input!} dontes={(approved, reason) => dontes({ id: approval.id, approved, reason })} />;
  }
  if (state === "output-error") return <div className="hiba">{part.errorText}</div>;
  if (state === "output-denied" || (state === "approval-responded" && !approval?.approved)) {
    return <div className="kartya halvany">A riport nem ment ki. {approval?.reason}</div>;
  }
  if (state === "output-available" && part.output) return <Eredmeny adat={part.output} />;
  return <Toltes kuldes={state === "approval-responded"} />;
}
