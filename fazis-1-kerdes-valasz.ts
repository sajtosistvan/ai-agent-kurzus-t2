// 1. FÁZIS: kérdés, válasz.
//
// A legkisebb agent: egy kérdés megy a modellnek, egy válasz jön vissza.
// Olvasd felülről lefelé, a fájl ebben a sorrendben fut.
//
// Indítás:  pnpm fazis1
// Saját kérdéssel:  pnpm fazis1 "Ide írd a kérdésed"

import { query } from "@anthropic-ai/claude-agent-sdk";
import { naploNyit } from "./naplo.ts"; // a részletes napló fájlba (naplo/ mappa)

console.log(`
==================================================================
 1. FÁZIS: kérdés, válasz
 Új ebben a fázisban: minden. Egy kérdés, egy válasz.
==================================================================`);

// ============================================================
// 1. PROMPT: mit kérünk, és milyen szerepben
// ============================================================

// A rendszerprompt a szerep: ezt te írod, a felhasználó nem látja.
const rendszerPrompt = `ROI-tanácsadó vagy egy AI-bevezetési csapatban.
A felhasználó leír egy folyamatot, amit AI agentre bízna.
Mondd meg röviden, magyarul, legfeljebb 6 sorban:
1. Mi a use case egy mondatban?
2. Hol keletkezne megtérülés: ügyfélélmény, bevétel, kockázat vagy kapacitásfeloldás?
3. Milyen számok kellenek ahhoz, hogy a megtérülést ki lehessen számolni?
Ne számolj és ne kérdezz vissza.`;

const kerdes =
  process.argv[2] ?? "Könyvelőiroda vagyunk. A bejövő számlákat kézzel rögzítjük, sok időt visz el.";

console.log("\n[TE] " + kerdes);

// ============================================================
// 2. HÍVÁS: a kérdés elmegy a modellnek
// ============================================================

const beallitasok = {
  model: "claude-haiku-5-5", // gyors és olcsó modell, a demóhoz elég
  systemPrompt: rendszerPrompt,
  tools: [], // a Claude Code beépített eszközei (fájlok, terminál) kikapcsolva
  settingSources: [], // a gépeden lévő Claude Code beállításokat nem töltjük be
  strictMcpConfig: true, // a fiókod csatlakozóit sem: csak az látszik, amit itt megadunk
};

console.log("\n[AGENT LOOP] elküldve a modellnek, várunk...");

// A query() üzeneteket ad vissza, ahogy történnek a dolgok. Végigmegyünk rajtuk.
const naplo = naploNyit("fazis-1", beallitasok.model, rendszerPrompt);
naplo.kerdes(kerdes);

for await (const uzenet of query({ prompt: kerdes, options: beallitasok })) {
  naplo.uzenet(uzenet); // minden üzenet megy a naplóba
  // ============================================================
  // 3. VÁLASZ: kiírjuk, amit a modell mondott
  // ============================================================
  if (uzenet.type === "assistant") {
    for (const blokk of uzenet.message.content) {
      if (blokk.type === "text") console.log("\n[MODELL] " + blokk.text);
    }
  }

  // Az utolsó üzenet mindig az összesítés.
  if (uzenet.type === "result") {
    console.log(`\n[KÉSZ] A modell ${uzenet.num_turns} kört futott, ${uzenet.duration_ms} ms alatt.`);
  }
}
