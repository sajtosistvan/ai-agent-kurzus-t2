// RIPORT: a kalkulátor eredményéből csomag, amit a második hívás megkap.
// Ez a fájl nem számol és nem hív modellt. A hívás az agent-loop.ts-ben van.
// Ugyanez a szerep Claude Code-ban: .claude/agents/riport-agent.md

import type { Kimenet } from "./eszkozok.ts";

// A riport szövegének kiszedése és a figyelmeztetés ugyanaz, mint az 5. szinten, ezért a gyökérből jön.
export { riportFigyelmeztetes, riportSzoveg } from "../kalkulator-eszkozok.ts";

export type EszkozEsemeny = {
  nev: string;
  bemenet: unknown;
  eredmeny: Kimenet;
};

// A riport rövid szöveg. A gondolkodás a hívásban ki van kapcsolva, ez a keret a szövegé.
export const RIPORT_MAX_TOKEN = 1500;

export const RIPORT_PROMPT = `Befektetési összefoglalót írsz egy AI-bevezetési csapatnak. Magyarul, legfeljebb 6 sorban.
A felhasználói üzenet JSON: a kérdés és a kalkulátorok nyers eredménye. Eszközöd nincs. Fejben ne számolj, és ne írj olyan számot, ami nincs a JSON-ban.
Ha egy eredmény ok: false, vagy az ertek null, azt mondd ki. Ne helyettesítsd becsléssel.
A végén: megéri-e, mikor térül meg, és mi a legnagyobb bizonytalanság.
A soft előnyöket (például gyorsabb feldolgozás) külön sorban említsd, szám nélkül.`;

// Riportot csak akkor írunk, ha ebben a felhasználói körben a roi_szamol sikeresen lefutott.
export function kellRiport(esemenyek: EszkozEsemeny[]): boolean {
  return esemenyek.some((e) => e.nev === "roi_szamol" && e.eredmeny.ok === true);
}

// A csomag a nyers események másolata. Új számot nem teszünk bele.
export function riportCsomag(kerdes: string, esemenyek: EszkozEsemeny[]) {
  return {
    kerdes,
    szamitasok: esemenyek.map((e) => ({
      eszkoz: e.nev,
      bemenet: e.bemenet,
      eredmeny: e.eredmeny,
    })),
  };
}
