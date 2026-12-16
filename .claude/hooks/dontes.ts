type Bemenet = {
  parancs: string;
  valtozott: () => boolean;
  ujjlenyomat: () => string;
  legutobbi: () => { ujjlenyomat: string; sikeres: boolean } | null;
};

// null: mehet a parancs. Szöveg: megáll, és ezt az üzenetet kapja Claude.
export function dontes({ parancs, valtozott, ujjlenyomat, legutobbi }: Bemenet): string | null {
  if (!/\bgit\b[^|;&\n]*\bcommit\b/.test(parancs)) return null;
  if (/\bEVAL_KIHAGYAS=1\b/.test(parancs)) return null;
  if (!valtozott()) return null;

  const eval_ = legutobbi();
  if (eval_?.ujjlenyomat === ujjlenyomat()) {
    return eval_.sikeres ? null : "Megállítva: a legutóbbi eval sikertelen. Nézd meg: evals/riport/legutobbi.md, javíts, és futtasd újra: pnpm eval";
  }
  return [
    "Megállítva: az agentek viselkedése változott (prompt, eszköz vagy kalkulátor), de azóta nem futott eval.",
    "Futtasd: pnpm eval. Ha sikeres, vedd fel az evals/riport mappát is a commitba.",
    "Kihagyni csak a felhasználó kifejezett kérésére szabad: EVAL_KIHAGYAS=1 git commit ...",
  ].join("\n");
}
