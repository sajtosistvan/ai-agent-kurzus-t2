// 2/c FÁZIS: kérdés, két eszköz egymás után, válasz. Ez a teljes ROI.
//
// A 2/b fázisra épül. Ami ÚJ, azt "ÚJ:" megjegyzés jelöli.
// A modell most KÉT eszközt kap:
//   capex_szamol   a 2/b fázisból: a fejlesztés hosszából kiszámolja az egyszeri költséget
//   roi_szamol     ÚJ: a determinisztikus hard ROI kalkulátor (roi-kalkulator.ts)
// A modell előbb a CAPEX-et kéri, aztán az eredményt továbbadja a ROI kalkulátornak.
// Egy kérdésedre így legalább HÁROMSZOR fut: két eszközkérés, a végén a válasz.
//
// Indítás:  pnpm fazis2c

import { query, tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { capexSzamol } from "./capex-kalkulator.ts";
import { roiSzamol } from "./roi-kalkulator.ts"; // ÚJ: a második kalkulátor
import { naploNyit } from "./naplo.ts"; // a részletes napló fájlba (naplo/ mappa)

console.log(`
==================================================================
 2/c FÁZIS: kérdés, két eszköz egymás után, válasz
 Új ebben a fázisban: a második eszköz, a teljes ROI kalkulátor.
==================================================================`);

// ============================================================
// AZ ELSŐ ESZKÖZ (a 2/b fázisból): CAPEX
// ============================================================

const capexEszkoz = tool(
  "capex_szamol",
  "Kiszámolja egy agent bevezetésének egyszeri költségét (CAPEX) a fejlesztés hosszából. Fejben ne számolj.",
  {
    fejlesztes_honap: z.number().describe("Hány hónapig tart a fejlesztés"),
  },
  async (bemenet) => {
    console.log("\n[ESZKÖZ capex_szamol] ezt kapta:", bemenet);
    const eredmeny = capexSzamol(bemenet.fejlesztes_honap);
    console.log("[ESZKÖZ capex_szamol] ezt adja vissza:", eredmeny);
    return { content: [{ type: "text", text: JSON.stringify(eredmeny) }], isError: !eredmeny.ok };
  },
);

// ============================================================
// ÚJ: A MÁSODIK ESZKÖZ: a teljes hard ROI
// ============================================================

const roiEszkoz = tool(
  "roi_szamol",
  "Kiszámol EGY hard ROI mutatót egy folyamat automatizálásához. Ha több mutató kell, hívd meg többször. Fejben ne számolj.",
  {
    // A kapcsoló: ezt az agent maga választja. A számokat a felhasználó szövegéből tölti ki, a CAPEX-et a másik eszköz eredményéből.
    metrika: z
      .enum(["megterules_ido", "roi_12_havi", "netto_haszon"])
      .describe(
        "KAPCSOLÓ: melyik mutatót számolja ki. Te választod a kérdés alapján: megterules_ido = a projekt indulásától hány hónap alatt térül meg (break-even), roi_12_havi = az első 12 hónap megtérülése százalékban, netto_haszon = havi nettó haszon forintban, teljes hatásnál.",
      ),
    ora_koltseg_ft: z.number().describe("A munkatárs teljes óraköltsége forintban"),
    perc_per_tranzakcio: z.number().describe("Egy tranzakcióra jutó idő percben"),
    tranzakcio_per_ho: z.number().describe("Havi tranzakciószám"),
    atvett_arany: z.number().describe("Az agent által átvett munka aránya, 0 és 1 között"),
    ai_koltseg_per_ho_ft: z.number().describe("Az AI-használat havi költsége forintban"),
    egyszeri_koltseg_ft: z.number().describe("A bevezetés egyszeri költsége forintban (CAPEX): a capex_szamol eszköz eredménye"),
    fejlesztes_honap: z.number().describe("Hány hónapig tart a fejlesztés az éles indulásig"),
    felfutas_honap: z.number().describe("Az éles indulás után hány hónap alatt éri el a teljes hatást"),
  },
  async (bemenet) => {
    console.log("\n[ESZKÖZ roi_szamol] ezt kapta:", bemenet);
    const eredmeny = roiSzamol(bemenet);
    console.log("[ESZKÖZ roi_szamol] ezt adja vissza:", eredmeny);
    return { content: [{ type: "text", text: JSON.stringify(eredmeny) }], isError: !eredmeny.ok };
  },
);

// ÚJ: most két eszköz kerül a "szerverbe".
const eszkozSzerver = createSdkMcpServer({ name: "roi", version: "1.0.0", tools: [capexEszkoz, roiEszkoz] });

// ============================================================
// 1. PROMPT
// ============================================================

// ÚJ: a prompt megmondja a két eszköz sorrendjét.
const rendszerPrompt = `ROI-tanácsadó vagy egy AI-bevezetési csapatban.
A felhasználó leír egy folyamatot számokkal. Két eszközöd van, fejben ne számolj.
Először a capex_szamol eszközzel számold ki az egyszeri költséget a fejlesztés hosszából.
Utána a roi_szamol eszközzel számold ki a hard ROI-t, az egyszeri költség helyére a capex_szamol eredményét írd.
Az eszköz egyszerre egy mutatót ad: te döntöd el a kérdés alapján, melyiket kéred (megtérülési idő, 12 havi ROI vagy havi nettó haszon).
Csak olyan számot írj le, amit a felhasználó adott meg vagy az eszköz adott vissza. Ha egy másik esetre is kíváncsi vagy, futtasd újra az eszközt.
Utána foglald össze magyarul, legfeljebb 6 sorban: megéri-e, mikor térül meg, és mi a legnagyobb bizonytalanság.`;

const kerdes =
  process.argv[2] ??
  `Könyvelőiroda vagyunk. Havonta 1200 bejövő számlát rögzítünk kézzel, egy számla 5 perc.
A könyvelő teljes óraköltsége 6000 Ft. Az agent a munka 70 százalékát tudná átvenni.
Az AI-használat havi 40 000 Ft lenne.
A fejlesztés 3 hónap, utána 4 hónap alatt éri el a teljes hatást. Megéri?`;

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
  mcpServers: { roi: eszkozSzerver },
  allowedTools: ["mcp__roi__capex_szamol", "mcp__roi__roi_szamol"], // ÚJ: mindkét eszköz engedélyezve
};

console.log("\n[AGENT LOOP] elküldve a modellnek a két eszköz leírásával együtt, várunk...");

const naplo = naploNyit("fazis-2c", beallitasok.model, rendszerPrompt);
naplo.kerdes(kerdes);

for await (const uzenet of query({ prompt: kerdes, options: beallitasok })) {
  naplo.uzenet(uzenet); // minden üzenet megy a naplóba
  // ============================================================
  // 3. VÁLASZ: ugyanaz, mint a 2/b fázisban, csak most több kör fut le.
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
    console.log(`\n[KÉSZ] A modell ${uzenet.num_turns} kört futott: minden eszközkérés egy kör, az utolsóban válaszolt.`);
  }
}
