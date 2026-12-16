import { useEffect, useRef } from "react";
import type { ChatUzenet } from "../agents/orchestrator/agent.ts";

type Hivas = { id: string; agent: string; eszkoz: string; allapot: string; input: unknown; output: unknown; hiba?: string };
type Part = { type: string; toolCallId?: string; state?: string; input?: unknown; output?: unknown; errorText?: string; preliminary?: boolean };

const SZAKERTO: Record<string, string> = { folyamat_elemzo: "folyamat-elemzo", roi_szamolo: "roi-szamolo" };

// Kiszedi az eszközhívásokat egy üzenetből, a szakértők belső hívásaival együtt.
function hivasok(parts: readonly Part[], agent = "orchestrator"): Hivas[] {
  return parts.flatMap((p) => {
    if (!p.type.startsWith("tool-") || !p.toolCallId) return [];
    const eszkoz = p.type.slice("tool-".length);
    const belso = (p.output as { parts?: Part[] } | undefined)?.parts;
    const allapot = p.preliminary ? "dolgozik" : (p.state ?? "");
    const hivas = { id: p.toolCallId, agent, eszkoz, allapot, input: p.input, output: belso ? undefined : p.output, hiba: p.errorText };
    return [hivas, ...(belso ? hivasok(belso, SZAKERTO[eszkoz]) : [])];
  });
}

// Meres: az orchestrator és a szakértők ideje és tokenjei egy válaszon belül.
function meresek(uzenet: ChatUzenet) {
  const szakertok = uzenet.parts.flatMap((p) =>
    (p.type === "tool-folyamat_elemzo" || p.type === "tool-roi_szamolo") && p.state === "output-available" ? [p.output.metadata] : [],
  );
  return [uzenet.metadata, ...szakertok].filter((m) => m?.tokenek !== undefined);
}

// Ugyanez a böngésző konzoljára, állapotváltásonként egyszer.
export function useDebugKonzol(uzenetek: ChatUzenet[]) {
  const kiirt = useRef(new Set<string>());
  useEffect(() => {
    for (const h of uzenetek.flatMap((u) => hivasok(u.parts as Part[]))) {
      const kulcs = `${h.id}:${h.allapot}`;
      if (h.allapot === "input-streaming" || kiirt.current.has(kulcs)) continue;
      kiirt.current.add(kulcs);
      console.log(`%c[${h.agent}]%c ${h.eszkoz} ${h.allapot}`, "color:#0a7d6c;font-weight:bold", "", { input: h.input, output: h.output, hiba: h.hiba });
    }
  }, [uzenetek]);
}

export function DebugPanel({ uzenetek, allapot }: { uzenetek: ChatUzenet[]; allapot: string }) {
  return (
    <aside className="debug">
      <h2>Debug <span>{allapot}</span></h2>
      {uzenetek.filter((u) => u.role === "assistant").map((u, i) => (
        <section key={u.id}>
          <h3>{i + 1}. válasz</h3>
          {hivasok(u.parts as Part[]).map((h) => (
            <details key={h.id} className={h.agent === "orchestrator" ? "" : "belso"}>
              <summary>
                <b>{h.agent}</b> → {h.eszkoz} <i className={h.hiba ? "rossz" : ""}>{h.allapot}</i>
              </summary>
              <pre>{JSON.stringify(h.hiba ? { input: h.input, hiba: h.hiba } : { input: h.input, output: h.output }, null, 2)}</pre>
            </details>
          ))}
          {meresek(u).map((m, j) => (
            <p key={j}>{m!.agent}: {((m!.ms ?? 0) / 1000).toFixed(1)} mp, {m!.tokenek} token</p>
          ))}
        </section>
      ))}
    </aside>
  );
}
