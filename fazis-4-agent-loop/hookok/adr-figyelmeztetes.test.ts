import { test } from "node:test";
import assert from "node:assert/strict";
import { NAGY_DIFF_FAJL, NAGY_DIFF_SOR, adrFigyelmeztetes, diffMeret, main, numstatBont } from "./adr-figyelmeztetes.ts";

test("a numstat sort, törlést és bináris fájlt is beolvassa", () => {
  const sorok = numstatBont("10\t2\ta.ts\n-\t-\tb.bin\n\n");
  assert.deepEqual(sorok, [
    { hozzaadott: 10, torolt: 2, fajl: "a.ts" },
    { hozzaadott: 0, torolt: 0, fajl: "b.bin" },
  ]);
  assert.deepEqual(diffMeret(sorok), { sor: 12, fajl: 2 });
});

test("kis diffre nincs WARNING", () => {
  assert.equal(adrFigyelmeztetes({ sor: NAGY_DIFF_SOR - 1, fajl: 1 }), null);
  assert.equal(adrFigyelmeztetes({ sor: 0, fajl: 0 }), null);
  assert.equal(adrFigyelmeztetes({ sor: 10, fajl: NAGY_DIFF_FAJL - 1 }), null);
});

test("sok sor vagy sok fájl WARNING, a commit szövegben megmarad", () => {
  const sorokMiatt = adrFigyelmeztetes({ sor: NAGY_DIFF_SOR, fajl: 1 });
  const fajlokMiatt = adrFigyelmeztetes({ sor: 0, fajl: NAGY_DIFF_FAJL });
  assert.match(sorokMiatt ?? "", /^WARNING:/);
  assert.match(sorokMiatt ?? "", /A commit létrejön/);
  assert.match(fajlokMiatt ?? "", /INDEX\.md/);
});

test("a main kilépési kódja 0, staged diff mellett is", () => {
  assert.equal(main(), 0);
});
