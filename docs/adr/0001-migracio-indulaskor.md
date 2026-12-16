# ADR-0001: A migráció az alkalmazás indulásakor fut

- Dátum: 2026-12-16
- Állapot: elfogadott

## Kontextus

A migrációt eredetileg a `railway.json` kiadás előtti parancsa futtatta volna. Új Railway-szolgáltatás ezt a fájlt már nem olvassa, ezért az első kiadás üres adatbázissal indult el.

## Döntés

A `pnpm start` előbb a `pnpm db:setup` parancsot futtatja, és csak utána indítja a szervert.

## Következmények

- Bármelyik platformon ugyanúgy működik, külön beállítás nélkül.
- Hibás migrációnál az alkalmazás nem indul el.
- Az indulás kicsit lassabb, mert minden induláskor ellenőrzi a migrációkat.

## Elvetett alternatívák

- `.railway/railway.ts` (Infrastructure as Code): új függőséget és a Railwayhez kötött beállítást hozna.
- A migráció kézi futtatása: könnyű elfelejteni.
