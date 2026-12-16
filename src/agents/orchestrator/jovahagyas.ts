import type { ModelMessage } from "ai";
import { z } from "zod";
import { feltetelekSema, type Feltetelek } from "../../kalkulator/roi.ts";

export const jovahagyasSema = z.object({ jovahagyva: z.boolean(), feltetelek: feltetelekSema });

// A jóváhagyást kód ellenőrzi, nem a prompt: a beszélgetésből kikeressük a legutóbbi jóváhagyott űrlapot.
// Egy jóváhagyás egy számításra érvényes, ezért az utolsó sikeres számításnál megállunk.
export function jovahagyottFeltetelek(uzenetek: ModelMessage[]): Feltetelek | null {
  const eredmenyek = uzenetek.flatMap((u) => (u.role === "tool" ? u.content : [])).filter((r) => r.type === "tool-result");

  for (const r of eredmenyek.reverse()) {
    const sikeres = r.output.type === "json" || r.output.type === "text";
    if (r.toolName === "roi_szamolo" && sikeres) return null;
    if (r.toolName === "feltetelek_jovahagyasa" && r.output.type === "json") {
      const urlap = jovahagyasSema.safeParse(r.output.value);
      return urlap.success && urlap.data.jovahagyva ? urlap.data.feltetelek : null;
    }
  }
  return null;
}
