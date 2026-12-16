// NAPLÓ: minden LLM hívás részletesen, JSON fájlba.
//
// Amit megmutat: a modell NEM emlékszik. Minden hívásnál újra megkapja a teljes beszélgetést:
// a rendszerpromptot, az eszközök listáját és az összes eddigi üzenetet. A napló ezért minden
// hívásnál eltárolja a teljes KÉRÉST és a VÁLASZT. Hívásról hívásra látszik, ahogy a "messages" lista nő.
// A fájlok a naplo/ mappába kerülnek, futásonként egy.
//
// Használat egy fázisban:
//   const naplo = naploNyit("fazis-2c", beallitasok.model, rendszerPrompt);
//   naplo.kerdes(kerdes);          // amikor a felhasználó üzenete elmegy
//   naplo.uzenet(uzenet);          // a query() minden üzenetére

import { mkdirSync, writeFileSync } from "node:fs";

// Az Agent SDK üzenetei sokfélék, itt csak a naplózáshoz kellő mezőket olvassuk ki.
type Uzenet = { type: string; [mezo: string]: any };

const ketjegy = (n: number) => String(n).padStart(2, "0");
const ora = (d = new Date()) => `${ketjegy(d.getHours())}:${ketjegy(d.getMinutes())}:${ketjegy(d.getSeconds())}`;
const nap = (d = new Date()) => `${d.getFullYear()}-${ketjegy(d.getMonth() + 1)}-${ketjegy(d.getDate())}`;

// Ha a szöveg JSON, objektumként tesszük a naplóba, hogy olvasható legyen.
function kibont(szoveg: unknown): unknown {
  try {
    return typeof szoveg === "string" ? JSON.parse(szoveg) : szoveg;
  } catch {
    return szoveg;
  }
}

// A modell válaszának darabjai, a naplóba nem való részek nélkül.
function blokkok(content: any[]): any[] {
  return content
    .filter((b) => b.type === "text" || b.type === "tool_use" || (b.type === "thinking" && b.thinking))
    .map((b) => {
      if (b.type === "thinking") return { type: "thinking", thinking: b.thinking };
      if (b.type === "tool_use") return { type: "tool_use", id: b.id, name: b.name, input: b.input };
      return { type: "text", text: b.text };
    });
}

export function naploNyit(
  fazis: string,
  modell: string,
  rendszerPrompt: string,
  ir?: (json: string) => void, // a teszt ide kapja a JSON-t, élesben fájlba írunk
) {
  let utvonal = "";
  if (!ir) {
    mkdirSync("naplo", { recursive: true });
    utvonal = `naplo/${nap()}_${ora().replaceAll(":", "-")}_${fazis}.json`;
    ir = (json) => writeFileSync(utvonal, json);
    console.log(`\n[NAPLÓ] a részletes napló ide készül: ${utvonal}`);
  }
  const kiir = ir;

  // A beszélgetés úgy, ahogy a modellnek elmegy: ez a lista megy el újra és újra.
  const messages: { role: "user" | "assistant"; content: any }[] = [];
  let tools: string[] = []; // milyen eszközöket lát a modell
  let aktualisHivas = ""; // az éppen naplózott hívás azonosítója (egy hívás több darabban érkezhet)
  let aktualisValasz: any[] = []; // az éppen érkező válasz darabjai
  let marElment = 0; // a lista első ennyi eleme már egy korábbi hívásban is elment

  // Ez kerül a fájlba.
  const naplo = {
    fazis,
    indult: `${nap()} ${ora()}`,
    megjegyzes: "Minden hívás 'keres.messages' listája a teljes addigi beszélgetés. A modell nem emlékszik, mindent újra megkap.",
    hivasok: [] as any[],
    korok: [] as any[],
  };
  const ment = () => kiir(JSON.stringify(naplo, null, 2));

  return {
    utvonal,

    // A felhasználó új üzenete bekerül a beszélgetésbe. A következő hívás már ezzel együtt megy.
    kerdes(szoveg: string) {
      messages.push({ role: "user", content: szoveg });
    },

    uzenet(uzenet: Uzenet) {
      // Induláskor az SDK megmondja, milyen eszközöket lát a modell.
      if (uzenet.type === "system" && uzenet.subtype === "init") tools = uzenet.tools ?? [];

      // A modell válasza. Új azonosító = új LLM hívás, vagyis előtte elment egy teljes kérés.
      if (uzenet.type === "assistant") {
        const uj = blokkok(uzenet.message.content);
        if (uzenet.message.id !== aktualisHivas) {
          aktualisHivas = uzenet.message.id;
          const t = uzenet.message.usage ?? {};
          const gyorsitotarbol = t.cache_read_input_tokens ?? 0;
          aktualisValasz = uj;
          const valasz = { role: "assistant" as const, content: aktualisValasz };
          naplo.hivasok.push({
            sorszam: naplo.hivasok.length + 1,
            ido: ora(),
            bemenet_token: (t.input_tokens ?? 0) + gyorsitotarbol + (t.cache_creation_input_tokens ?? 0),
            ebbol_gyorsitotarbol: gyorsitotarbol,
            // A KÉRÉS: pillanatkép arról, amit a modell ennél a hívásnál megkapott.
            keres: {
              model: modell,
              system: rendszerPrompt,
              tools,
              uj_uzenetek_az_elozo_hivas_ota: messages.length - marElment,
              messages: structuredClone(messages),
            },
            // A VÁLASZ: amit a modell visszaadott.
            valasz,
          });
          marElment = messages.length;
          messages.push(valasz); // a válasz is a beszélgetés része lesz
        } else {
          // Ugyanannak a válasznak egy újabb darabja: a beszélgetésben egy üzenet marad.
          aktualisValasz.push(...uj);
        }
      }

      // Az eszköz lefutott a mi gépünkön. Az eredménye bekerül a beszélgetésbe, és a következő hívással megy el.
      if (uzenet.type === "user" && Array.isArray(uzenet.message?.content)) {
        for (const blokk of uzenet.message.content) {
          if (blokk.type !== "tool_result") continue;
          const tartalom = Array.isArray(blokk.content) && blokk.content.length === 1 ? kibont(blokk.content[0].text) : blokk.content;
          const eredmeny = { type: "tool_result", tool_use_id: blokk.tool_use_id, content: tartalom };
          const utolso = messages.at(-1)!;
          if (utolso.role === "user" && Array.isArray(utolso.content)) utolso.content.push(eredmeny);
          else messages.push({ role: "user", content: [eredmeny] });
        }
      }

      // A modell végzett ezzel a körrel: nem kért több eszközt.
      if (uzenet.type === "result") {
        naplo.korok.push({
          llm_hivasok_eddig: naplo.hivasok.length,
          idotartam_mp: Math.round(uzenet.duration_ms / 100) / 10,
          kimenet_token: uzenet.usage?.output_tokens,
          koltseg_usd: Math.round((uzenet.total_cost_usd ?? 0) * 10000) / 10000,
        });
      }

      ment();
    },
  };
}
