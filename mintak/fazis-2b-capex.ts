// 2/b FÁZIS: kérdés, eszközhasználat, válasz.
//
// Az 1. fázisra épül. Ami ÚJ, azt "ÚJ:" megjegyzés jelöli.
// A modell kap egy eszközt: a CAPEX kalkulátort (capex-kalkulator.ts). Egyetlen számot vár: a hónapok számát.
// Egy kérdésedre a modell most KÉTSZER fut: először eszközt kér, másodszor válaszol.
// A kettő között a mi kódunk számol. Ezt a kört az Agent SDK futtatja: ez az agent loop.
//
// Indítás:  pnpm fazis2b

import { query, tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk"; // ÚJ: tool, createSdkMcpServer
import { z } from "zod"; // ÚJ: ezzel írjuk le, milyen bemenetet vár az eszköz
import { capexSzamol } from "./capex-kalkulator.ts"; // ÚJ: a kalkulátor
import { naploNyit } from "./naplo.ts"; // a részletes napló fájlba (naplo/ mappa)

console.log(`
==================================================================
 2/b FÁZIS: kérdés, eszközhasználat, válasz
 Új ebben a fázisban: a modell eszközt kap, a számolást a mi kódunk végzi.
==================================================================`);

// ============================================================
// ÚJ: AZ ESZKÖZ. Név, leírás, bemenet, és a függvény, ami lefut.
// ============================================================

const capexEszkoz = tool(
  "capex_szamol",
  "Kiszámolja egy agent bevezetésének egyszeri költségét (CAPEX) a fejlesztés hosszából. Fejben ne számolj.",
  {
    fejlesztes_honap: z.number().describe("Hány hónapig tart a fejlesztés"),
  },
  async (bemenet) => {
    // Ez a függvény a MI gépünkön fut le, amikor a modell az eszközt kéri.
    console.log("\n[ESZKÖZ] a kalkulátor ezt kapta:", bemenet);
    const eredmeny = capexSzamol(bemenet.fejlesztes_honap);
    console.log("[ESZKÖZ] a kalkulátor ezt adja vissza:", eredmeny);
    return { content: [{ type: "text", text: JSON.stringify(eredmeny) }], isError: !eredmeny.ok };
  },
);

// Az eszközt egy kis "szerverbe" csomagoljuk, így tudja az Agent SDK átadni a modellnek.
const eszkozSzerver = createSdkMcpServer({ name: "roi", version: "1.0.0", tools: [capexEszkoz] });

// ============================================================
// 1. PROMPT
// ============================================================

// ÚJ: a prompt megmondja, hogy számolni csak az eszközzel szabad.
const rendszerPrompt = `ROI-tanácsadó vagy egy AI-bevezetési csapatban.
A felhasználó megmondja, meddig tart egy agent fejlesztése. Számold ki a bevezetés egyszeri költségét (CAPEX) a capex_szamol eszközzel, fejben ne számolj.
Csak olyan számot írj le, amit a felhasználó adott meg vagy az eszköz adott vissza.
Utána válaszolj magyarul, legfeljebb 3 sorban.`;

const kerdes =
  process.argv[2] ??
  `Könyvelőiroda vagyunk. A bejövő számlákat párosító agent fejlesztése 3 hónapig tart. Mennyibe kerül a bevezetés?`;

console.log("\n[TE] " + kerdes);

// ============================================================
// 2. HÍVÁS
// ============================================================

const beallitasok = {
  model: "claude-haiku-5-5",
  systemPrompt: rendszerPrompt,
  tools: [],
  settingSources: [],
  strictMcpConfig: true,
  mcpServers: { roi: eszkozSzerver }, // ÚJ: átadjuk az eszközt
  allowedTools: ["mcp__roi__capex_szamol"], // ÚJ: és engedélyezzük, hogy a modell kérés nélkül használhassa
};

console.log("\n[AGENT LOOP] elküldve a modellnek az eszköz leírásával együtt, várunk...");

const naplo = naploNyit("fazis-2b", beallitasok.model, rendszerPrompt);
naplo.kerdes(kerdes);

for await (const uzenet of query({ prompt: kerdes, options: beallitasok })) {
  naplo.uzenet(uzenet); // minden üzenet megy a naplóba
  // ============================================================
  // 3. VÁLASZ. ÚJ: most már többféle üzenet jön, mert a modell több kört fut.
  // ============================================================
  if (uzenet.type === "assistant") {
    for (const blokk of uzenet.message.content) {
      if (blokk.type === "text") console.log("\n[MODELL] " + blokk.text);
      if (blokk.type === "tool_use") console.log("\n[MODELL] eszközt kér: " + blokk.name);
    }
  }
  if (uzenet.type === "user") {
    console.log("\n[AGENT LOOP] az eszköz eredménye visszament a modellnek, újra ő jön...");
  }

  if (uzenet.type === "result") {
    console.log(`\n[KÉSZ] A modell ${uzenet.num_turns} kört futott: az elsőben eszközt kért, a másodikban válaszolt.`);
  }
}
