// RIPORT: a kalkulátor eredményéből csomag, amit a második hívás megkap.
// Ez a fájl nem számol és nem hív modellt. A hívás az agent-loop.ts-ben van.
// Ugyanez a szerep Claude Code-ban: .claude/agents/riport-agent.md

import type { Kimenet } from "./eszkozok.ts";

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

export type SzovegBlokk = { type: string; text?: string };

// Csak a text blokkok. A thinking blokk (üres szöveggel is) nem összefoglaló.
export function riportSzoveg(blokkok: readonly SzovegBlokk[]): string {
  return blokkok
    .filter((b) => b.type === "text" && typeof b.text === "string")
    .map((b) => (b.text ?? "").trim())
    .filter((sor) => sor !== "")
    .join("\n\n");
}

// Üres vagy max_tokens miatt félbeszakadt riport: a ciklus ezt írja ki, és a hívás ettől még lefutott.
export function riportFigyelmeztetes(be: { stopReason: string | null; szoveg: string }): string | null {
  const ures = be.szoveg.trim() === "";
  const levagva = be.stopReason === "max_tokens";
  if (ures && levagva) {
    return "[GUARDRAIL] A riport üres: a hívás max_tokens miatt állt meg, szövegblokk nem érkezett. A gondolkodás elfogyaszthatta a keretet.";
  }
  if (ures) return "[GUARDRAIL] A riport-agent nem adott szöveget.";
  if (levagva) return "[GUARDRAIL] A riport max_tokens miatt félbeszakadt, a szöveg hiányos lehet.";
  return null;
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
