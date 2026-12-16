import { generateText, Output } from "ai";
import { z } from "zod";
import { modell } from "../src/agents/kozos/modell.ts";
import type { Futas } from "./futas.ts";

// Ahol a szöveg jelentése számít, egy modell dönt, egyetlen jól körülírt szempont szerint.
// Amit kóddal ellenőrizni lehet (szám, eszközhívás, adatbázis), azt az esetek.ts kóddal nézi.
export async function biro(futas: Futas, szempont: string): Promise<boolean> {
  const { output } = await generateText({
    model: modell,
    output: Output.object({ schema: z.object({ indoklas: z.string(), teljesul: z.boolean() }) }),
    prompt: `<kerdes>${futas.kerdes}</kerdes>
<valasz>${futas.valasz}</valasz>
<szempont>${szempont}</szempont>
Döntsd el, hogy a válaszra teljesül-e a szempont. Csak a válasz szövegét vedd figyelembe.`,
  });
  return output.teljesul;
}
