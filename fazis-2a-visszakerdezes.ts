// 2/a FÁZIS: kérdés, visszakérdezés, válasz.
//
// Az 1. fázisra épül. Ami ÚJ, azt "ÚJ:" megjegyzés jelöli.
// A visszakérdezés nem külön funkció: a modell válasza egyszerűen egy kérdés.
// Ami kell hozzá: a beszélgetés több körös legyen, és az agent emlékezzen az előzményre.
//
// Indítás:  pnpm fazis2a      Kilépés: üres sor (Enter)

import { query } from "@anthropic-ai/claude-agent-sdk";
import { beker } from "./terminal.ts"; // ÚJ: be kell olvasnunk, amit válaszolsz
import { naploNyit } from "./naplo.ts"; // a részletes napló fájlba (naplo/ mappa)

console.log(`
==================================================================
 2/a FÁZIS: kérdés, visszakérdezés, válasz
 Új ebben a fázisban: több körös beszélgetés, az agent emlékszik az előzményre.
==================================================================`);

// ============================================================
// 1. PROMPT
// ============================================================

// ÚJ: a prompt megengedi, sőt előírja a visszakérdezést.
const rendszerPrompt = `ROI-tanácsadó vagy egy AI-bevezetési csapatban.
A felhasználó leír egy folyamatot, amit AI agentre bízna.
Ha a leírásból nem derül ki, havonta hány darabról van szó, kérdezz vissza. Egyszerre egy kérdést tegyél fel.
Ha már tudod, mondd meg röviden, magyarul, legfeljebb 6 sorban: mi a use case, hol keletkezne megtérülés
(ügyfélélmény, bevétel, kockázat vagy kapacitásfeloldás), és milyen számok kellenek még a megtérülés kiszámolásához.
Számolni még nem tudsz, ne számolj.`;

let kerdes =
  process.argv[2] ?? "Könyvelőiroda vagyunk. A bejövő számlákat kézzel rögzítjük, sok időt visz el.";

console.log("\n[TE] " + kerdes);

// ============================================================
// 2. HÍVÁS, most már ciklusban
// ============================================================

const beallitasok = {
  model: "claude-haiku-5-5",
  systemPrompt: rendszerPrompt,
  tools: [],
  settingSources: [],
  strictMcpConfig: true,
};

// ÚJ: a beszélgetés azonosítója. Ezzel folytatjuk a következő körben, így megmarad az előzmény.
const naplo = naploNyit("fazis-2a", beallitasok.model, rendszerPrompt);

let beszelgetesId: string | undefined;
let kor = 0;

// ÚJ: külső ciklus. Minden menet: a te üzeneted megy, a modell válaszol, aztán megint te jössz.
while (true) {
  kor++;
  naplo.kerdes(kerdes);
  console.log(`\n[AGENT LOOP] ${kor}. kör: elküldve a modellnek${beszelgetesId ? " (az előzménnyel együtt)" : ""}, várunk...`);

  // ÚJ: a resume mondja meg, melyik beszélgetést folytatjuk. Az első körben még üres.
  for await (const uzenet of query({ prompt: kerdes, options: { ...beallitasok, resume: beszelgetesId } })) {
    naplo.uzenet(uzenet); // minden üzenet megy a naplóba
    if (uzenet.type === "assistant") {
      for (const blokk of uzenet.message.content) {
        if (blokk.type === "text") console.log("\n[MODELL] " + blokk.text);
      }
    }

    if (uzenet.type === "result") {
      beszelgetesId = uzenet.session_id; // ÚJ: megjegyezzük, hogy a következő kör ide csatlakozzon
    }
  }

  // ÚJ: a modell végzett a körével. Ha kérdezett, most válaszolhatsz. Üres sorral kilépsz.
  kerdes = await beker("\n[TE] ");
  if (kerdes === "") break;
}

console.log(`\n[KÉSZ] ${kor} kör volt. A visszakérdezéshez nem kellett új eszköz, csak emlékezet.`);
process.exit(0);
