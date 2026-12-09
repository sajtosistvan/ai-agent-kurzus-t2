// Sorok a terminálból vagy egy csőből. A sorok akkor is megmaradnak, ha közben a modell válaszol.
// A stdin vége (Ctrl+D, vagy a cső elfogy) nullát ad, nem hibát.

import { createInterface } from "node:readline";
import type { Readable, Writable } from "node:stream";

export function kilepes(sor: string): boolean {
  const szo: string = sor.trim().toLowerCase();
  return szo === "" || szo === "vége" || szo === "vege" || szo === "exit";
}

export function sorBeolvas(bemenet: Readable, kimenet: Writable, felirat: string) {
  const sorok: string[] = [];
  let vege: boolean = false;
  let varo: (() => void) | null = null;

  const ebreszt = (): void => {
    if (varo && (sorok.length > 0 || vege)) {
      const f = varo;
      varo = null;
      f();
    }
  };

  const tty: boolean =
    "isTTY" in bemenet && bemenet.isTTY === true && "isTTY" in kimenet && kimenet.isTTY === true;
  const rl = createInterface({ input: bemenet, output: kimenet, terminal: tty });
  rl.on("line", (sor: string) => {
    sorok.push(sor);
    ebreszt();
  });
  rl.on("close", () => {
    vege = true;
    ebreszt();
  });

  return {
    kovetkezo(): Promise<string | null> {
      kimenet.write(felirat);
      const kesz = (resolve: (sor: string | null) => void): boolean => {
        if (sorok.length > 0) {
          resolve(sorok.shift() ?? null);
          return true;
        }
        if (vege) {
          resolve(null);
          return true;
        }
        return false;
      };
      return new Promise((resolve) => {
        if (kesz(resolve)) return;
        varo = () => {
          kesz(resolve);
        };
        if (kesz(resolve)) varo = null;
      });
    },
    zar(): void {
      if (!vege) rl.close();
    },
  };
}
