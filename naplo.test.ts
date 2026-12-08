// A napló tesztje: modellhívás és fájl nélkül. A napló minden változásnál a teljes JSON-t adja át.
import { test } from "node:test";
import assert from "node:assert/strict";
import { naploNyit } from "./naplo.ts";

function probaNaplo() {
  let utolso = "{}";
  const naplo = naploNyit("proba", "claude-haiku-5-5", "Te egy ROI-tanácsadó vagy.", (json) => (utolso = json));
  return { naplo, json: () => JSON.parse(utolso) };
}
const valasz = (id: string, content: unknown[]) => ({ type: "assistant", message: { id, content, usage: { input_tokens: 100, cache_read_input_tokens: 20 } } });

test("az első hívás kérése: rendszerprompt, eszközök és az egyetlen üzenet", () => {
  const { naplo, json } = probaNaplo();
  naplo.kerdes("Megéri?");
  naplo.uzenet({ type: "system", subtype: "init", tools: ["mcp__roi__capex_szamol"] });
  naplo.uzenet(valasz("a1", [{ type: "thinking", thinking: "", signature: "x" }, { type: "text", text: "Kiszámolom." }]));
  const n = json();
  assert.equal(n.fazis, "proba");
  assert.equal(n.hivasok.length, 1);
  const h = n.hivasok[0];
  assert.equal(h.sorszam, 1);
  assert.equal(h.keres.model, "claude-haiku-5-5");
  assert.equal(h.keres.system, "Te egy ROI-tanácsadó vagy.");
  assert.deepEqual(h.keres.tools, ["mcp__roi__capex_szamol"]);
  assert.deepEqual(h.keres.messages, [{ role: "user", content: "Megéri?" }]);
  assert.deepEqual(h.valasz.content, [{ type: "text", text: "Kiszámolom." }], "üres gondolkodás blokk kimarad");
  assert.equal(h.bemenet_token, 120);
});

test("a második hívás kérése a TELJES beszélgetést újra tartalmazza", () => {
  const { naplo, json } = probaNaplo();
  naplo.kerdes("A fejlesztés 3 hónap. Mennyi a CAPEX?");
  naplo.uzenet(valasz("a1", [{ type: "tool_use", id: "t1", name: "mcp__roi__capex_szamol", input: { fejlesztes_honap: 3 } }]));
  naplo.uzenet({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t1", content: [{ type: "text", text: '{"capex_ft":2400000}' }] }] } });
  naplo.uzenet(valasz("a2", [{ type: "text", text: "2 400 000 Ft." }]));
  const [elso, masodik] = json().hivasok;
  assert.equal(elso.keres.messages.length, 1, "az első kérés utólag nem változik");
  assert.equal(masodik.keres.messages.length, 3);
  assert.deepEqual(masodik.keres.messages[0], elso.keres.messages[0], "az első üzenet újra elmegy");
  assert.equal(masodik.keres.messages[1].role, "assistant");
  assert.equal(masodik.keres.messages[1].content[0].name, "mcp__roi__capex_szamol");
  assert.deepEqual(masodik.keres.messages[2], { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: { capex_ft: 2400000 } }] });
  assert.equal(masodik.keres.uj_uzenetek_az_elozo_hivas_ota, 2);
});

test("ugyanannak a hívásnak a több darabja egy hívás, egy üzenet", () => {
  const { naplo, json } = probaNaplo();
  naplo.kerdes("Megéri?");
  naplo.uzenet(valasz("a1", [{ type: "text", text: "egy" }]));
  naplo.uzenet(valasz("a1", [{ type: "tool_use", id: "t1", name: "x", input: {} }]));
  assert.equal(json().hivasok.length, 1);
  assert.equal(json().hivasok[0].valasz.content.length, 2);
});

test("új körben az előzmény megmarad, a kör összesítése bekerül", () => {
  const { naplo, json } = probaNaplo();
  naplo.kerdes("Megéri?");
  naplo.uzenet(valasz("a1", [{ type: "text", text: "Hány hónap a fejlesztés?" }]));
  naplo.uzenet({ type: "result", num_turns: 1, duration_ms: 3456, total_cost_usd: 0.0123, usage: { output_tokens: 77 } });
  naplo.kerdes("3 hónap.");
  naplo.uzenet(valasz("a2", [{ type: "text", text: "Köszönöm." }]));
  const n = json();
  assert.deepEqual(n.hivasok[1].keres.messages.map((m: any) => m.role), ["user", "assistant", "user"]);
  assert.deepEqual(n.korok[0], { llm_hivasok_eddig: 1, idotartam_mp: 3.5, kimenet_token: 77, koltseg_usd: 0.0123 });
});
