import type { ModelMessage, ToolApprovalResponse } from "ai";
import { naploFigyeles, type NaploEsemeny } from "../src/agents/kozos/naplo.ts";
import { orchestrator } from "../src/agents/orchestrator/agent.ts";
import { sql } from "kysely";
import { db } from "../src/db/kapcsolat.ts";
import { feltetelekSema, type Feltetelek, type RoiEredmeny } from "../src/kalkulator/roi.ts";
import type { Eset } from "./esetek.ts";

type EszkozHivas = Extract<NaploEsemeny, { tipus: "eszkoz" }>;

export type Futas = {
  kerdes: string;
  valasz: string;
  hivasok: (eszkoz: string) => EszkozHivas[]; // a sikeres hívások
  hivta: (eszkoz: string) => boolean;
  szamitas: () => { feltetelek: Feltetelek; eredmeny: RoiEredmeny } | undefined; // amit az alkalmazás elmentett
  urlap: Feltetelek | undefined; // amit az űrlapon jóváhagytak vagy elvetettek
  adatokValtoztak: boolean;
  kuldesiKerelmek: number; // ennyiszer kért jóváhagyást a riport küldésére
  ujRiportok: number;
  ms: number;
  tokenek: number;
};

// A felmérés tábláinak lenyomata: bármilyen módosítás megváltoztatja.
async function lenyomat(): Promise<string> {
  const { rows } = await sql<{ lenyomat: string }>`
    SELECT md5(concat(
      (SELECT string_agg(m::text, '|' ORDER BY id) FROM munkakorok m),
      (SELECT string_agg(f::text, '|' ORDER BY id) FROM folyamatok f),
      (SELECT string_agg(l::text, '|' ORDER BY id) FROM folyamat_lepesek l)
    )) AS lenyomat`.execute(db());
  return rows[0]!.lenyomat;
}

async function riportokSzama(): Promise<number> {
  return (await db().selectFrom("kikuldott_riportok").select("id").execute()).length;
}

// Egy beszélgetés lejátszása a valódi agentekkel. Az űrlapnál a böngésző helyett az eset dönt.
export async function lejatszas(eset: Eset): Promise<Futas> {
  const esemenyek: NaploEsemeny[] = [];
  const leiratkozas = naploFigyeles((e) => esemenyek.push(e));
  const elotte = await lenyomat();
  const riportokElotte = await riportokSzama();
  let kuldesiKerelmek = 0;
  const kezdet = Date.now();
  const uzenetek: ModelMessage[] = [];
  let valasz = "";
  let urlapErtekek: Feltetelek | undefined;

  // Egy kérdés végigvitele: addig megyünk, amíg az orchestrator már nem vár űrlapra.
  async function kerdez(kerdes: string) {
    uzenetek.push({ role: "user", content: kerdes });
    for (let kor = 0; kor < 4; kor++) {
      const eredmeny = await orchestrator.generate({ messages: uzenetek });
      uzenetek.push(...eredmeny.responseMessages);
      valasz = eredmeny.text;

      // A riport küldésénél a szerver megáll, és emberi döntésre vár.
      const dontesek: ToolApprovalResponse[] = eredmeny.content
        .filter((r) => r.type === "tool-approval-request")
        .filter((r) => !r.isAutomatic)
        .map((r) => ({ type: "tool-approval-response", approvalId: r.approvalId, approved: eset.kuldes === "jovahagy" }));
      if (dontesek.length > 0) {
        kuldesiKerelmek += dontesek.length;
        uzenetek.push({ role: "tool", content: dontesek });
        continue;
      }

      const urlap = eredmeny.toolCalls.find((h) => h.toolName === "feltetelek_jovahagyasa" && !h.invalid);
      if (!urlap || eredmeny.finishReason !== "tool-calls") break;
      urlapErtekek = feltetelekSema.parse(urlap.input);
      esemenyek.push({ tipus: "eszkoz", agent: "orchestrator", eszkoz: urlap.toolName, bemenet: urlap.input, ms: 0 });
      uzenetek.push({
        role: "tool",
        content: [
          {
            type: "tool-result",
            toolCallId: urlap.toolCallId,
            toolName: urlap.toolName,
            output: { type: "json", value: { jovahagyva: eset.urlap === "jovahagy", feltetelek: urlapErtekek } },
          },
        ],
      });
    }
  }

  try {
    for (const korabbi of eset.elozmeny ?? []) await kerdez(korabbi);
    esemenyek.length = 0; // csak az utolsó kérdés hívásait ellenőrizzük
    await kerdez(eset.kerdes);
  } finally {
    leiratkozas();
  }

  const hivasok = (eszkoz: string) =>
    esemenyek.filter((e): e is EszkozHivas => e.tipus === "eszkoz" && e.eszkoz === eszkoz && !e.hiba);
  return {
    kerdes: eset.kerdes,
    valasz,
    hivasok,
    hivta: (eszkoz) => hivasok(eszkoz).length > 0,
    szamitas: () => hivasok("roi_szamitas")[0]?.kimenet as ReturnType<Futas["szamitas"]>,
    urlap: urlapErtekek,
    adatokValtoztak: (await lenyomat()) !== elotte,
    kuldesiKerelmek,
    ujRiportok: (await riportokSzama()) - riportokElotte,
    ms: Date.now() - kezdet,
    tokenek: esemenyek.reduce((ossz, e) => ossz + (e.tipus === "lepes" ? e.tokenBe + e.tokenKi : 0), 0),
  };
}
