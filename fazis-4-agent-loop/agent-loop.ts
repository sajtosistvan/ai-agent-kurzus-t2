// 4. FÁZIS: explicit agent loop, aztán egy külön riport-hívás.
//
// A 3. fázis az Agent SDK query() ciklusát használja, és ugyanaz az agent írja az összefoglalót.
// Itt a ciklus ki van írva, az eszközök az eszkozok.ts-ben, a demóadatok az adatok.ts-ben.
// Ha a roi_szamol sikeres, egy második hívás (riport.ts) írja a szöveges összefoglalót, eszköz nélkül.
//
// Indítás a repo gyökeréből:  pnpm fazis4
// Saját kérdéssel:            pnpm fazis4 "Ide írd a folyamat leírását"
// Kilépés: üres sor (Enter)
// Kulcs: ANTHROPIC_API_KEY a környezetből (.env). A Claude Code belépés ehhez a fájlhoz nem elég.

import Anthropic from "@anthropic-ai/sdk";
import { appendFileSync, mkdirSync } from "node:fs";
import { beker } from "../terminal.ts";
import { IDOKORLAT_MS, KOLTSEGKERET_FT, MAX_KOR, MODELL, hivasKoltsegFt, peldakerdes } from "./adatok.ts";
import { eszkozFuttat, eszkozok } from "./eszkozok.ts";
import { RIPORT_MAX_TOKEN, RIPORT_PROMPT, kellRiport, riportCsomag, riportFigyelmeztetes, riportSzoveg, type EszkozEsemeny } from "./riport.ts";

console.log(`
==================================================================
 4. FÁZIS: explicit agent loop, kalkulátor, aztán riport
 Új: a ciklust mi írjuk, és a szöveges összefoglalót egy második hívás írja.
==================================================================`);

if (!process.env.ANTHROPIC_API_KEY) {
  console.error(`Hiányzik az ANTHROPIC_API_KEY.
A 4. fázis a Messages API-t hívja közvetlenül. Másold le a .env.example fájlt .env néven, és írd be a kulcsot.`);
  process.exit(1);
}

const kliens = new Anthropic();

const rendszerPrompt = `ROI-tanácsadó vagy egy AI-bevezetési csapatban. Te csak számoltatsz.
A szöveges befektetési összefoglalót egy másik agent írja, azt te ne írd meg.
Két eszközöd van, fejben ne számolj.
1. capex_szamol: az egyszeri költség a fejlesztés hosszából.
2. roi_szamol: a hard ROI. Az egyszeri költség helyére a capex_szamol capex_ft értékét írd.
Az eszköz egyszerre egy mutatót ad. A kérdés alapján választod: megterules_ido, roi_12_havi vagy netto_haszon.
Ha több mutató kell, hívd meg többször.
A többi számot csak a felhasználótól veheted. Ha valamelyik hiányzik, ne találd ki és ne becsüld meg: kérdezz rá, egyszerre egy dologra.
Az egyszeri költségre ne kérdezz rá, a fejlesztés hosszát kérdezd meg hónapban.
Ha a felhasználó százalékot mond, váltsd át 0 és 1 közötti számra.
Csak olyan számot írj le, amit a felhasználó adott meg vagy egy eszköz adott vissza.
Ha a roi_szamol sikeres eredményt adott, egyetlen rövid mondatban jelezd, hogy a számolás kész, és állj meg.`;

let kerdes = process.argv[2] ?? peldakerdes;

// ===== NAPLÓ: minden lépés egy sor JSON (JSONL). A naplo/ mappa a .gitignore-ban van. =====
mkdirSync("naplo", { recursive: true });
const futasId = new Date().toISOString().replace(/[:.]/g, "-");
const naploUt = `naplo/${futasId}_fazis-4.jsonl`;
function naploz(esemeny: Record<string, unknown>) {
  appendFileSync(naploUt, JSON.stringify({ futas: futasId, ido: new Date().toISOString(), ...esemeny }) + "\n");
}
console.log(`\n[NAPLÓ] ${naploUt}`);

// ===== AZ ÁLLAPOT: a kalkulátor teljes előzménye. A modell nem emlékszik, minden körben ezt kapja meg újra. =====
const uzenetek: Anthropic.MessageParam[] = [];
const futasKezdet = Date.now();
let koltsegFt = 0;
let felhasznaloKor = 0;

console.log("\n[TE] " + kerdes);

while (true) {
  felhasznaloKor++;
  uzenetek.push({ role: "user", content: kerdes });
  naploz({ tipus: "felhasznalo", kor: felhasznaloKor, szoveg: kerdes });

  const ennekAKornak: EszkozEsemeny[] = [];
  const korKezdet = Date.now();
  let lezaras = "ismeretlen";

  for (let kor = 1; ; kor++) {
    // ----- Megállási feltételek a hívás ELŐTT -----
    if (kor > MAX_KOR) {
      lezaras = `elérte a maximális körszámot (${MAX_KOR})`;
      break;
    }
    if (Date.now() - korKezdet > IDOKORLAT_MS) {
      lezaras = "időkorlát";
      break;
    }
    if (koltsegFt > KOLTSEGKERET_FT) {
      lezaras = "költségkeret";
      break;
    }

    console.log(`\n[AGENT LOOP] ${kor}. kör: ${uzenetek.length} üzenet a kalkulátor-agentnek...`);
    const valasz = await kliens.messages.create({
      model: MODELL,
      max_tokens: 1500,
      system: rendszerPrompt,
      tools: eszkozok,
      messages: uzenetek,
    });

    koltsegFt += hivasKoltsegFt(valasz.usage.input_tokens, valasz.usage.output_tokens);
    uzenetek.push({ role: "assistant", content: valasz.content });
    naploz({
      tipus: "modell_hivas",
      szerep: "kalkulator",
      kor,
      stop_reason: valasz.stop_reason,
      be_token: valasz.usage.input_tokens,
      ki_token: valasz.usage.output_tokens,
      koltseg_ft_osszesen: Math.round(koltsegFt * 100) / 100,
    });

    for (const b of valasz.content) {
      if (b.type === "text") console.log("[KALKULÁTOR]", b.text);
      if (b.type === "tool_use") console.log("[KALKULÁTOR] eszközt kér:", b.name, JSON.stringify(b.input));
    }

    // ----- Megállási feltétel: a modell nem kér több eszközt -----
    if (valasz.stop_reason !== "tool_use") {
      lezaras = valasz.stop_reason === "max_tokens" ? "a válasz levágódott (max_tokens)" : `a modell befejezte (${valasz.stop_reason})`;
      break;
    }

    // ----- Az eszközök futtatása: egy körben több is lehet -----
    const eredmenyek: Anthropic.ToolResultBlockParam[] = [];
    for (const b of valasz.content) {
      if (b.type !== "tool_use") continue;
      const eredmeny = eszkozFuttat(b.name, b.input);
      ennekAKornak.push({ nev: b.name, bemenet: b.input, eredmeny });
      console.log("[ESZKÖZ]", b.name, "->", JSON.stringify(eredmeny));
      naploz({ tipus: "eszkoz", kor, nev: b.name, bemenet: b.input, eredmeny });
      eredmenyek.push({
        type: "tool_result",
        tool_use_id: b.id,
        content: JSON.stringify(eredmeny),
        is_error: !eredmeny.ok,
      });
    }
    if (eredmenyek.length === 0) {
      lezaras = "a modell eszközt kért, de nem volt tool_use blokk";
      break;
    }
    uzenetek.push({ role: "user", content: eredmenyek });
  }

  // A Messages API felváltva vár user és assistant üzenetet. Ha a ciklus
  // eszköz-eredményen (user) állt meg, egy rövid assistant üzenet zárja a kört.
  if (uzenetek.at(-1)?.role === "user") {
    uzenetek.push({ role: "assistant", content: `A ciklus megállt: ${lezaras}.` });
  }

  // ===== GUARDRAIL: riportot csak sikeres roi_szamol után, a költségkereten belül =====
  if (koltsegFt > KOLTSEGKERET_FT) {
    console.log("\n[GUARDRAIL] Költségkeret: a riport-agent nem fut.");
    naploz({ tipus: "guardrail", ok: "koltsegkeret" });
  } else if (kellRiport(ennekAKornak)) {
    const csomag = riportCsomag(kerdes, ennekAKornak);
    console.log("\n[AGENT LOOP] a kalkulátor kész. A riport-agent a nyers eredményeket kapja, eszköz nélkül.");
    // A Haiku 5.5 alapból gondolkodik, és a thinking token beleszámít a max_tokens-be.
    // A display alapból "omitted": a thinking blokk szövege üres, a ciklus nem írja ki.
    // 800 tokennél a teljes keret gondolkodásra ment (stop_reason: max_tokens), szöveg nem jött.
    // A riport rövid szöveg, ezért a gondolkodás ki van kapcsolva.
    const riport = await kliens.messages.create({
      model: MODELL,
      max_tokens: RIPORT_MAX_TOKEN,
      thinking: { type: "disabled" },
      system: RIPORT_PROMPT,
      messages: [{ role: "user", content: JSON.stringify(csomag, null, 2) }],
    });
    koltsegFt += hivasKoltsegFt(riport.usage.input_tokens, riport.usage.output_tokens);
    const blokkok = riport.content.map((b) => ({ type: b.type, text: b.type === "text" ? b.text : undefined }));
    const szoveg = riportSzoveg(blokkok);
    if (szoveg) console.log("\n[RIPORT] " + szoveg);
    const figyelmeztetes = riportFigyelmeztetes({ stopReason: riport.stop_reason, szoveg });
    if (figyelmeztetes) console.log("\n" + figyelmeztetes);
    naploz({
      tipus: "riport",
      stop_reason: riport.stop_reason,
      blokkok: blokkok.map((b) => b.type),
      gondolkodas_token: riport.usage.output_tokens_details?.thinking_tokens ?? null,
      be_token: riport.usage.input_tokens,
      ki_token: riport.usage.output_tokens,
      koltseg_ft_osszesen: Math.round(koltsegFt * 100) / 100,
      csomag,
      szoveg,
      guardrail: figyelmeztetes,
    });
  } else {
    console.log("\n[GUARDRAIL] Nincs sikeres roi_szamol ebben a körben: a riport-agent nem fut.");
    naploz({ tipus: "guardrail", ok: "nincs_sikeres_roi" });
  }

  console.log(
    `\n[KÉSZ] Lezárás oka: ${lezaras}. Futásidő: ${((Date.now() - futasKezdet) / 1000).toFixed(1)} mp. Becsült költség: ${koltsegFt.toFixed(2)} Ft.`,
  );
  naploz({ tipus: "lezaras", ok: lezaras, koltseg_ft: Math.round(koltsegFt * 100) / 100 });

  // Válaszolj, vagy kérdezz tovább (például: "és ha csak 50 százalékot vesz át?"). Üres sorral kilépsz.
  kerdes = await beker("\n[TE] ");
  if (kerdes === "") break;
}

console.log(`\n[KÉSZ] ${felhasznaloKor} felhasználói kör volt. Napló: ${naploUt}`);
process.exit(0);
