# Konvenciók az ai-sdk mappához

Ez a mappa a ROI-agent Vercel AI SDK-val megírt változata. Tananyag: a hallgatók a kézzel írt szintek mellé teszik, és sorról sorra összevetik. A gyökér `CLAUDE.md` szabályai itt is érvényesek, ez a fájl csak azt írja le, ami ebben a mappában más vagy fontosabb.

## Mielőtt kódot írsz

- Olvasd el a `docs/brs.md`-t és a `docs/architektura.md`-t. Ami a BRS-ben kívül esik, azt ne építsd meg.
- Az AI SDK 7-es neveit ne emlékezetből írd. Nézd meg a Context7 dokumentációban (`/vercel/ai`), vagy a telepített csomag típusaiban (`node_modules/ai`).

## Szemléltető kód

- Egy fájl egy gondolat. Két fájl van, harmadik ne készüljön.
- Felülről lefelé olvasható szkript, legfelső szintű kóddal. Nincs osztály, nincs segédmodul, nincs absztrakció a jövőre.
- Minden fájl elején megjegyzés: mit mutat meg, és a kézzel írt szintek közül melyiknek felel meg.
- Ahol a keret levesz rólunk valamit, ott egy sor megjegyzés mondja meg, mit: például `// a kézi változatban ez a for ciklus volt (3-agent-loop.ts)`.
- Rövid maradjon: az `eszkozok.ts` legfeljebb 60, a `roi-agent.ts` legfeljebb 80 sor.

## Nyelv és stílus

- Azonosítók, megjegyzések és kimenet magyarul. Az azonosítók ékezet nélküliek (`eszkozok`, `uzenetek`).
- A változók kiírt típusannotációt kapnak, ahol a típus nem nyilvánvaló.
- Az importok `.ts` kiterjesztéssel hivatkoznak.
- Futásidejű TypeScript-szintaxis (`enum`, `namespace`) nem használható, mert a Node csak törli a típusokat.

## Amit nem csinálunk

- Nincs webes felület, nincs auth, nincs adatbázis, nincs teszt ebben a mappában.
- A számolást nem írjuk újra: a gyökér `capex-kalkulator.ts` és `roi-kalkulator.ts` függvényeit importáljuk.
- Új csomag nem kell: az `ai`, az `@ai-sdk/anthropic` és a `zod` már telepítve van.
- A `.env` fájlt ne olvasd be, és a kulcsot ne írd ki.

## Ellenőrzés

- `pnpm typecheck` zöld legyen.
- `pnpm ai-sdk` a mintakérdésre ezt adja: CAPEX 2 400 000 Ft, megtérülés a 11. hónapban. Ez éles, fizetős hívás, egyszer futtasd.

## Döntések

Ha döntés születik (keretrendszer, szerkezet, függőség), ADR készül a `docs/adr/` alá. Nagy változás commitja ADR nélkül megáll a hookon.
