// 3. FÁZIS: a ROI-kalkulátor agent.
//
// A 2/a és a 2/c fázis együtt. Ami ÚJ, azt "ÚJ:" megjegyzés jelöli.
//   a 2/a-ból: több körös beszélgetés, visszakérdezés
//   a 2/c-ből: a két eszköz, a CAPEX kalkulátor és a hard ROI kalkulátor
// ÚJ: ha hiányzik egy szám, az agent addig kérdez, amíg minden megvan, és csak utána számoltat.
//
// Indítás:  pnpm fazis3      Kilépés: üres sor (Enter)

import { query, tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { capexSzamol } from "./capex-kalkulator.ts";
import { roiSzamol } from "./roi-kalkulator.ts";
import { beker } from "./terminal.ts";
import { naploNyit } from "./naplo.ts"; // a részletes napló fájlba (naplo/ mappa)

console.log(`
==================================================================
 3. FÁZIS: a ROI-kalkulátor agent
 Új ebben a fázisban: hiányzó számnál visszakérdez, és csak teljes adattal számoltat.
==================================================================`);

// ============================================================
// A KÉT ESZKÖZ (a 2/c fázisból)
// ============================================================

// ÚJ (a 2/c-hez képest): minden szám lehet null is. A modell így jelezheti, hogy valamit nem tud,
// a kalkulátor pedig null-ra hibát ad, és megnevezi, mi hiányzik. Találgatni így nem lehet észrevétlenül.
const szam = (leiras: string) =>
  z.number().nullable().describe(leiras + ". Ha a felhasználó nem adta meg, null legyen, ne becsüld meg.");

const capexEszkoz = tool(
  "capex_szamol",
  "Kiszámolja egy agent bevezetésének egyszeri költségét (CAPEX) a fejlesztés hosszából. Fejben ne számolj.",
  {
    fejlesztes_honap: szam("Hány hónapig tart a fejlesztés"),
  },
  async (bemenet) => {
    console.log("\n[ESZKÖZ capex_szamol] ezt kapta:", bemenet);
    const eredmeny = capexSzamol(bemenet.fejlesztes_honap);
    console.log("[ESZKÖZ capex_szamol] ezt adja vissza:", eredmeny);
    return { content: [{ type: "text", text: JSON.stringify(eredmeny) }], isError: !eredmeny.ok };
  },
);

const roiEszkoz = tool(
  "roi_szamol",
  "Kiszámol EGY hard ROI mutatót egy folyamat automatizálásához. Ha több mutató kell, hívd meg többször. Fejben ne számolj.",
  {
    // A kapcsoló: ezt az agent maga választja. A számokat a felhasználótól veszi, a CAPEX-et a másik eszköztől.
    metrika: z
      .enum(["megterules_ido", "roi_12_havi", "netto_haszon"])
      .describe(
        "KAPCSOLÓ: melyik mutatót számolja ki. Te választod a kérdés alapján: megterules_ido = a projekt indulásától hány hónap alatt térül meg (break-even), roi_12_havi = az első 12 hónap megtérülése százalékban, netto_haszon = havi nettó haszon forintban, teljes hatásnál.",
      ),
    ora_koltseg_ft: szam("A munkatárs teljes óraköltsége forintban"),
    perc_per_tranzakcio: szam("Egy tranzakcióra jutó idő percben"),
    tranzakcio_per_ho: szam("Havi tranzakciószám"),
    atvett_arany: szam("Az agent által átvett munka aránya, 0 és 1 között"),
    ai_koltseg_per_ho_ft: szam("Az AI-használat havi költsége forintban"),
    egyszeri_koltseg_ft: szam("A bevezetés egyszeri költsége forintban (CAPEX): a capex_szamol eszköz eredménye"),
    fejlesztes_honap: szam("Hány hónapig tart a fejlesztés az éles indulásig"),
    felfutas_honap: szam("Az éles indulás után hány hónap alatt éri el a teljes hatást"),
  },
  async (bemenet) => {
    console.log("\n[ESZKÖZ roi_szamol] ezt kapta:", bemenet);
    const eredmeny = roiSzamol(bemenet);
    console.log("[ESZKÖZ roi_szamol] ezt adja vissza:", eredmeny);
    return { content: [{ type: "text", text: JSON.stringify(eredmeny) }], isError: !eredmeny.ok };
  },
);

const eszkozSzerver = createSdkMcpServer({ name: "roi", version: "1.0.0", tools: [capexEszkoz, roiEszkoz] });

// ============================================================
// 1. PROMPT
// ============================================================

// ÚJ: a két korábbi prompt együtt, plusz a szabály a hiányzó adatra.
const rendszerPrompt = `ROI-tanácsadó vagy egy AI-bevezetési csapatban.
A felhasználó leír egy folyamatot, amit AI agentre bízna. A feladatod kiszámolni a hard ROI-t. Két eszközöd van: előbb a capex_szamol adja meg az egyszeri költséget a fejlesztés hosszából, utána a roi_szamol számol, az egyszeri költség helyére a capex_szamol eredményét írd.
Az eszköz egyszerre egy mutatót ad: te döntöd el a kérdés alapján, melyiket kéred (megtérülési idő, 12 havi ROI vagy havi nettó haszon).
A többi számot csak a felhasználótól veheted. Ha valamelyik hiányzik, ne találd ki és ne becsüld meg: kérdezz rá, egyszerre egy dologra. Az egyszeri költségre ne kérdezz rá, helyette a fejlesztés hosszát kérdezd meg hónapban.
Fejben ne számolj. Ha a felhasználó százalékot mond, váltsd át 0 és 1 közötti számra.
Csak olyan számot írj le, amit a felhasználó adott meg vagy az eszköz adott vissza. Ha egy másik esetre is kíváncsi vagy, futtasd újra az eszközt.
Ha megvan az eredmény, foglald össze magyarul, legfeljebb 6 sorban: megéri-e, mikor térül meg,
és mi a legnagyobb bizonytalanság. A soft előnyöket (például gyorsabb feldolgozás) külön sorban említsd, szám nélkül.`;

// Ebből a leírásból szándékosan hiányzik két szám: az átvett arány és a fejlesztés hossza.
let kerdes =
  process.argv[2] ??
  `Könyvelőiroda vagyunk. Havonta 1200 bejövő számlát rögzítünk kézzel, egy számla 5 perc.
A könyvelő teljes óraköltsége 6000 Ft, az AI-használat havi 40 000 Ft lenne.
Az éles indulás után 4 hónap alatt éri el a teljes hatást. Megéri agentre bízni?`;

console.log("\n[TE] " + kerdes);

// ============================================================
// 2. HÍVÁS, ciklusban (a 2/a fázisból), két eszközzel (a 2/c fázisból)
// ============================================================

const beallitasok = {
  model: "claude-haiku-5-5",
  systemPrompt: rendszerPrompt,
  tools: [],
  settingSources: [],
  strictMcpConfig: true,
  mcpServers: { roi: eszkozSzerver },
  allowedTools: ["mcp__roi__capex_szamol", "mcp__roi__roi_szamol"],
};

const naplo = naploNyit("fazis-3", beallitasok.model, rendszerPrompt);

let beszelgetesId: string | undefined;
let kor = 0;

while (true) {
  kor++;
  naplo.kerdes(kerdes);
  console.log(`\n[AGENT LOOP] ${kor}. kör: elküldve a modellnek${beszelgetesId ? " (az előzménnyel együtt)" : ""}, várunk...`);

  for await (const uzenet of query({ prompt: kerdes, options: { ...beallitasok, resume: beszelgetesId } })) {
    naplo.uzenet(uzenet); // minden üzenet megy a naplóba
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
      beszelgetesId = uzenet.session_id;
    }
  }

  // A modell végzett a körével: vagy kérdezett, vagy megadta az eredményt.
  // Válaszolj, vagy kérdezz tovább (például: "és ha csak 50 százalékot vesz át?"). Üres sorral kilépsz.
  kerdes = await beker("\n[TE] ");
  if (kerdes === "") break;
}

console.log(`\n[KÉSZ] ${kor} kör volt.`);
process.exit(0);
