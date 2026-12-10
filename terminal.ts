// Segédfüggvény: kiír egy feliratot, és beolvas egy sort a terminálból vagy egy csőből.
// Ez csak vízvezeték, az agenthez nincs köze.
//
// A sorok akkor is megmaradnak, ha közben a modell válaszol (például csőből érkező kérdéseknél).
// A bemenet vége (Ctrl+D, vagy elfogy a cső) üres sort ad, nem hibát: a hívó ezt kilépésnek veszi.

import { createInterface } from "node:readline";
import type { Readable, Writable } from "node:stream";

export function kilepes(sor: string): boolean {
  const szo: string = sor.trim().toLowerCase();
  return szo === "" || szo === "vége" || szo === "vege" || szo === "exit";
}

export type SorOlvaso = { beker: (felirat: string) => Promise<string>; zar: () => void };

export function sorOlvaso(bemenet: Readable, kimenet: Writable): SorOlvaso {
  // Valódi terminálon a readline szerkeszthető sort ad (nyilak, törlés), csőnél sima soronkénti olvasást.
  const tty: boolean = "isTTY" in bemenet && bemenet.isTTY === true && "isTTY" in kimenet && kimenet.isTTY === true;
  const rl = createInterface({ input: bemenet, output: kimenet, terminal: tty });
  // Az aszinkron iterátor sorba gyűjti a beérkező sorokat, ezért egy sem vész el két bekérés között.
  const sorok = rl[Symbol.asyncIterator]();
  return {
    async beker(felirat: string): Promise<string> {
      kimenet.write(felirat);
      const sor = await sorok.next();
      return sor.done ? "" : sor.value.trim();
    },
    zar(): void {
      rl.close();
    },
  };
}

// A terminál olvasója az első bekérésnél jön létre, így a modul importja még nem foglalja le a stdin-t.
let terminal: SorOlvaso | null = null;

export function beker(felirat: string): Promise<string> {
  terminal ??= sorOlvaso(process.stdin, process.stdout);
  return terminal.beker(felirat);
}

export function zar(): void {
  terminal?.zar();
  terminal = null;
}
