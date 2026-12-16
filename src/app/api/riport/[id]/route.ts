import { riportTorzs } from "../../../../riport/riport.ts";

// A jóváhagyó kártya előnézete. Ugyanaz a függvény állítja elő, mint a kiküldött levelet.
export async function GET(_keres: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const torzs = Number.isInteger(id) ? await riportTorzs(id) : null;
  return torzs ? Response.json({ torzs }) : Response.json({ hiba: "Nincs ilyen számítás." }, { status: 404 });
}
