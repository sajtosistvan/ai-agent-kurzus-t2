# ROI-kalkulátor

Fullstack chat: egy orchestrator agent beszélget, és két szakértőnek delegál. A követelmények a `docs/brs.md`, a felépítés a `docs/architektura.md` fájlban vannak.

## Parancsok

| Cél | Parancs |
|---|---|
| Adatbázis indítása és feltöltése | `docker compose up -d --wait && pnpm db:setup` |
| Fejlesztői szerver | `pnpm dev` |
| Típusellenőrzés, tesztek | `pnpm typecheck`, `pnpm test` |
| Minőségmérés (fizetős modellhívás) | `pnpm eval`, egy eset: `pnpm eval -- törlési` |

## Szabályok

- Minden agent a `src/agents/<név>/` mappában él: `agent.ts`, `prompt.ts`, `tools/`. Egy eszköz egy fájl. A prompt egyetlen string, XML címkékkel tagolva.
- Az orchestrator csak beszélget és delegál. Adatbázist vagy kalkulátort nem kaphat eszközként.
- Kifelé ható vagy visszavonhatatlan eszköz csak `toolApproval` szabállyal kerülhet be, és az orchestratoré, mert alagent nem kérhet jóváhagyást.
- A modell nem számol. A képlet egyetlen helye a `src/kalkulator/roi.ts`, a korlátok a `feltetelekSema` sémában vannak.
- Ismétlődő lekérdezés Kysely query builderrel készül. A modell által írt SQL csak az `sqlFuttatas` függvényen át futhat.
- Minden eszköznek saját mappája van a `src/components/tools/` alatt: `index.tsx`, `toltes.tsx`, `eredmeny.tsx`.
- Lefutott migrációt nem írunk át, újat veszünk fel a `src/db/migraciok.ts` végére.
- Az AI SDK 7-es neveit a `node_modules/ai/docs` mappában ellenőrizd, ne emlékezetből írd.
- Az importok `.ts` és `.tsx` kiterjesztéssel hivatkoznak, mert a szkripteket a Node közvetlenül futtatja.
- Az azonosítók magyarul, ékezet nélkül vannak.

- A `mintak/` a korábbi, parancssori változat. Csak referencia, az új kód nem importál belőle.

## Döntések

Architekturális döntésnél ADR készül a `docs/adr/` mappába. Az `adr-figyelo` skill veszi észre, az `adr-iro` agent írja meg. Kereséskor a `docs/adr/INDEX.md` fájllal kezdd.

## Commit

Conventional commit, egy commit egy gondolat. Ha prompt, eszköz vagy kalkulátor változott, a commit előtt friss, sikeres `pnpm eval` kell. Ezt a `.claude/hooks/eval-or.ts` ellenőrzi. A riport (`evals/riport/`) is a commit része.
