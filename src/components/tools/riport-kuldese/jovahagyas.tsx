import type { InferToolInput } from "ai";
import { useEffect, useState } from "react";
import type { riport_kuldese } from "../../../agents/orchestrator/tools/riport-kuldese.ts";

type Level = Partial<InferToolInput<typeof riport_kuldese>>;

// A felhasználó pontosan azt látja, ami kimegy. Amíg az előnézet nem töltődött be, nem hagyhatja jóvá.
export function Jovahagyas({ level, dontes }: { level: Level; dontes: (jovahagyva: boolean, indok?: string) => void }) {
  const [torzs, setTorzs] = useState<string>();
  const [hiba, setHiba] = useState(false);
  const [indok, setIndok] = useState("");

  useEffect(() => {
    fetch(`/api/riport/${level.szamitas_id}`)
      .then((v) => (v.ok ? v.json() : Promise.reject(new Error(`HTTP ${v.status}`))))
      .then((adat: { torzs: string }) => setTorzs(adat.torzs))
      .catch(() => setHiba(true));
  }, [level.szamitas_id]);

  return (
    <div className="kartya jovahagyas">
      <h3>Elküldjem ezt a riportot?</h3>
      <dl>
        <dt>Címzett</dt><dd><b>{level.cimzett}</b></dd>
        <dt>Tárgy</dt><dd>{level.targy}</dd>
      </dl>
      <pre>{level.kisero}{"\n\n"}{torzs ?? (hiba ? "Az előnézet nem töltődött be." : "Előnézet betöltése…")}</pre>
      <div className="gombok">
        <button disabled={!torzs} onClick={() => dontes(true)}>Jóváhagyom, küldés</button>
        <button className="halk" onClick={() => dontes(false, indok.trim() || undefined)}>Nem küldöm el</button>
        <input value={indok} onChange={(e) => setIndok(e.target.value)} placeholder="Elutasítás oka (nem kötelező)" aria-label="Elutasítás oka" />
      </div>
    </div>
  );
}
