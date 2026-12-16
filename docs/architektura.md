# Architektúra

A követelmények a `brs.md` fájlban vannak. Ez a dokumentum a megvalósítás döntéseit írja le.

## Egy kérdés útja

1. A böngésző (`src/components/chat.tsx`, `useChat`) elküldi a beszélgetést a `/api/chat` végpontnak.
2. Az **orchestrator** eldönti, válaszol, visszakérdez vagy delegál.
3. A **szakértő** külön kontextusban dolgozik: csak a feladatot kapja meg. Lépései streamelve jelennek meg a böngészőben, az orchestrator viszont csak az összefoglalóját látja (`src/agents/kozos/delegalas.ts`).
4. Számítás előtt az orchestrator a `feltetelek_jovahagyasa` eszközt hívja. Ennek nincs szerveroldali futása: a böngésző űrlapot mutat, és a felhasználó döntése lesz az eredménye.
5. A `roi_szamolo` csak akkor indul, ha a beszélgetésben van jóváhagyott, még fel nem használt űrlap. Ezt kód ellenőrzi (`src/agents/orchestrator/jovahagyas.ts`). A jóváhagyott számokat is a kód adja át a számoló eszköznek, a modell nem gépeli át és nem módosíthatja őket.

## Az agentek

| Agent | Eszközei | Lépéskorlát |
|---|---|---|
| orchestrator | `folyamat_elemzo`, `feltetelek_jovahagyasa`, `roi_szamolo`, `riport_kuldese` | 8 |
| folyamat-elemzo | `folyamatok_listaja`, `folyamat_reszletei`, `sql_lekerdezes` | 6 |
| roi-szamolo | `roi_szamitas`, `korabbi_szamitasok` | 6 |

## Query builder vagy SQL

| | Query builder (Kysely) | SQL |
|---|---|---|
| Ki írja a lekérdezést | a kódunk, a modell csak paramétert ad | a modell |
| Mikor | ismert, ismétlődő kérdés | előre nem látható elemzői kérdés |
| Védelem | a zod séma szűkíti a paramétereket | egyetlen SELECT, `READ ONLY` tranzakció, csak olvasó felhasználó, időkorlát, sorkorlát |

## Ember a folyamatban

Két ponton dönt ember, két különböző mintával:

| | `feltetelek_jovahagyasa` | `riport_kuldese` |
|---|---|---|
| Mit kérünk az embertől | adatot: átírhatja a feltevéseket | igent vagy nemet egy kész műveletre |
| Megvalósítás | frontend tool, nincs `execute` | szerveroldali eszköz `toolApproval` szabállyal |
| Mi történik utána | a döntés lesz az eszköz eredménye | igen után a szerver lefuttatja az `execute` függvényt |
| Mi védi | zod séma, kód adja tovább a számokat | aláírt jóváhagyás (`JOVAHAGYAS_TITOK`), egy hívás egy küldés |

Az AI SDK-ban alagent eszköze nem kérhet jóváhagyást, ezért a `riport_kuldese` az orchestratoré.

## Eszközök a felületen

Négy minta van:

1. **Adat megjelenítése:** `folyamatok_listaja`, `folyamat_reszletei`, `sql_lekerdezes`, `korabbi_szamitasok`.
2. **Grafikon a számítás eredményéből:** `roi_szamitas`. Az adatsor csak a felületre megy, a modellnek nem küldjük el.
3. **Adatbekérés a felhasználótól:** `feltetelek_jovahagyasa`.
4. **Művelet jóváhagyása előnézettel:** `riport_kuldese`.

## Minőségmérés

Amit kóddal el lehet dönteni (szám, eszközhívás, adatbázis állapota), azt kód ellenőrzi. Modell csak ott bírál, ahol a szöveg jelentése számít. A riportban ujjlenyomat azonosítja, melyik prompt- és eszközváltozatra készült. Erre épül a commit előtti eval-őr.

## Kiadás

```
PR → CI (típusok, tesztek, build) + eval + code review → merge a main ágra
   → UAT kiadás → /api/health → elfogadás
   → ugyanaz a commit a production ágra → éles kiadás → /api/health
```
