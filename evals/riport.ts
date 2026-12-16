export type EsetEredmeny = {
  nev: string;
  kritikus: boolean;
  sikeres: boolean;
  ellenorzesek: Record<string, boolean>;
  kerdes: string;
  valasz: string;
  ms: number;
  tokenek: number;
};

type Bemenet = { eredmenyek: EsetEredmeny[]; arany: number; sikeres: boolean; kuszob: number; modell: string; ujjlenyomat: string };

export function riportKeszites({ eredmenyek, arany, sikeres, kuszob, modell, ujjlenyomat }: Bemenet): string {
  const jel = (ok: boolean) => (ok ? "✅" : "❌");
  const tokenek = eredmenyek.reduce((ossz, e) => ossz + e.tokenek, 0);
  return `# Eval riport

${jel(sikeres)} **${eredmenyek.filter((e) => e.sikeres).length} / ${eredmenyek.length} eset sikeres** (${Math.round(arany * 100)}%, küszöb: ${kuszob * 100}%, a kritikus eseteknek mind át kell menniük)

Modell: \`${modell}\`, összesen ${tokenek.toLocaleString("hu-HU")} token, ujjlenyomat: \`${ujjlenyomat}\`

| | Eset | Kritikus | Idő | Token |
|---|---|---|---|---|
${eredmenyek.map((e) => `| ${jel(e.sikeres)} | ${e.nev} | ${e.kritikus ? "igen" : ""} | ${(e.ms / 1000).toFixed(1)} mp | ${e.tokenek} |`).join("\n")}

## Részletek

${eredmenyek
  .map(
    (e) => `### ${jel(e.sikeres)} ${e.nev}

**Kérdés:** ${e.kerdes}

${Object.entries(e.ellenorzesek).map(([nev, ok]) => `- ${jel(ok)} ${nev}`).join("\n")}

${e.valasz.split("\n").map((sor) => `> ${sor}`).join("\n")}
`,
  )
  .join("\n")}`;
}
