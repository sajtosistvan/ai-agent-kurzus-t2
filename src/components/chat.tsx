"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import { useEffect, useRef, useState } from "react";
import type { ChatUzenet } from "../agents/orchestrator/agent.ts";
import { DebugPanel, useDebugKonzol } from "./debug-panel.tsx";
import { FeltetelekJovahagyasa } from "./tools/feltetelek-jovahagyasa/index.tsx";
import { RiportKuldese } from "./tools/riport-kuldese/index.tsx";
import { SzakertoKartya } from "./szakerto-kartya.tsx";

const PELDAK = [
  "Melyik a három legdrágább folyamatunk?",
  "Melyik munkakör tölti a legtöbb időt automatizálható lépésekkel?",
  "Mennyi idő alatt térül meg a bejövő számlák rögzítésének automatizálása?",
];

export function Chat() {
  const { messages, sendMessage, addToolOutput, addToolApprovalResponse, status, stop, error, regenerate } = useChat<ChatUzenet>({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    // Ha a felhasználó döntött (űrlap vagy küldés jóváhagyása), a beszélgetés magától folytatódik.
    sendAutomaticallyWhen: (allapot) =>
      lastAssistantMessageIsCompleteWithToolCalls(allapot) || lastAssistantMessageIsCompleteWithApprovalResponses(allapot),
  });
  const [szoveg, setSzoveg] = useState("");
  const [debug, setDebug] = useState(true);
  const alja = useRef<HTMLDivElement>(null);

  useDebugKonzol(messages);
  useEffect(() => {
    alja.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const dolgozik = status === "submitted" || status === "streaming";
  const dontesreVar = messages.at(-1)?.parts.some(
    (p) =>
      (p.type === "tool-feltetelek_jovahagyasa" && p.state === "input-available") ||
      (p.type === "tool-riport_kuldese" && p.state === "approval-requested"),
  );

  function kuldes(uzenet: string) {
    if (!uzenet.trim() || dolgozik || dontesreVar) return;
    sendMessage({ text: uzenet });
    setSzoveg("");
  }

  return (
    <div className={debug ? "keret debuggal" : "keret"}>
      <main className="chat">
        <header>
          <div>
            <h1>ROI-kalkulátor</h1>
            <p>Kőris Könyvelőiroda, folyamatfelmérés</p>
          </div>
          <button className="halk" onClick={() => setDebug(!debug)}>{debug ? "Debug elrejtése" : "Debug"}</button>
        </header>

        <div className="uzenetek">
          {messages.length === 0 && (
            <div className="peldak">
              {PELDAK.map((p) => (
                <button key={p} onClick={() => kuldes(p)}>{p}</button>
              ))}
            </div>
          )}

          {messages.map((uzenet) => (
            <div key={uzenet.id} className={`uzenet ${uzenet.role}`}>
              {uzenet.parts.map((part, i) => {
                switch (part.type) {
                  case "text":
                    return part.text ? <p key={i} className="szoveg">{part.text}</p> : null;
                  case "tool-folyamat_elemzo":
                    return <SzakertoKartya key={part.toolCallId} nev="Folyamatelemző" part={part} />;
                  case "tool-roi_szamolo":
                    return <SzakertoKartya key={part.toolCallId} nev="ROI-számoló" part={part} />;
                  case "tool-feltetelek_jovahagyasa":
                    return (
                      <FeltetelekJovahagyasa
                        key={part.toolCallId}
                        part={part}
                        dontes={(output) =>
                          addToolOutput({ tool: "feltetelek_jovahagyasa", toolCallId: part.toolCallId, output })
                        }
                      />
                    );
                  case "tool-riport_kuldese":
                    return <RiportKuldese key={part.toolCallId} part={part} dontes={addToolApprovalResponse} />;
                  default:
                    return null;
                }
              })}
            </div>
          ))}

          {status === "submitted" && <p className="halvany">Gondolkodom…</p>}
          {error && (
            <div className="hiba">
              {error.message} <button className="halk" onClick={() => regenerate()}>Újra</button>
            </div>
          )}
          <div ref={alja} />
        </div>

        <form className="beviteli" onSubmit={(e) => { e.preventDefault(); kuldes(szoveg); }}>
          <input
            value={szoveg}
            onChange={(e) => setSzoveg(e.target.value)}
            placeholder={dontesreVar ? "Előbb dönts a fenti kérdésről" : "Kérdezz a folyamataidról"}
            aria-label="Üzenet"
            disabled={dontesreVar}
          />
          {dolgozik ? <button type="button" onClick={stop}>Leállítás</button> : <button disabled={dontesreVar}>Küldés</button>}
        </form>
      </main>

      {debug && <DebugPanel uzenetek={messages} allapot={status} />}
    </div>
  );
}
