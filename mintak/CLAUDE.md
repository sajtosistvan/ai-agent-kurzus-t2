# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Mi ez a repó

Oktatási demó a robot_dreams AI agent kurzus 2. turnusához: parancssori ROI-kalkulátor agent, lépésről lépésre felépítve. A repó publikus (`sajtosistvan/ai-agent-kurzus-t2`), a hallgatók olvassák és futtatják. A kód ezért tananyag: az olvashatóság fontosabb, mint a tömörség vagy az ismétlés elkerülése.

## Parancsok

Csomagkezelő: pnpm. Node 22.18 vagy újabb kell, mert a Node közvetlenül futtatja a `.ts` fájlokat. Build lépés nincs.

| Cél | Parancs |
|---|---|
| Telepítés | `pnpm install` |
| Minden teszt | `pnpm test` (ez `node --test`, a `*.test.ts` fájlokat magától megtalálja) |
| Egy tesztfájl | `node --test roi-kalkulator.test.ts` |
| Egy teszt név szerint | `node --test --test-name-pattern="órai eset" roi-kalkulator.test.ts` |
| Típusellenőrzés | `pnpm typecheck` (`tsc --noEmit`; a `pnpm ellenoriz` ugyanez) |
| Egy szint futtatása | `pnpm szint1` … `pnpm szint5`, belső monológgal `pnpm szint3:monolog` |
| Korábbi fázisok | `pnpm fazis1`, `fazis2a`, `fazis2b`, `fazis2c`, `fazis3`, `fazis4` |
| Saját kérdés | `pnpm szint3 -- "A folyamat leírása"` |

Linter nincs beállítva.

A tesztekben nincs modellhívás, szabadon futtathatók. A `szint` és a `fazis` parancsok éles, fizetős API-hívást indítanak a `.env` kulcsával, a 4. szint és a `fazis2a`, `fazis3`, `fazis4` ráadásul a terminálról vár bemenetet. Ezeket csak akkor futtasd, ha a változás tényleg a modellhívást érinti.

## Három nemzedék él egymás mellett

1. `1-…` … `5-…` fájlok (`szintN`): a jelenlegi tananyag. Közvetlenül a Messages API-t hívják az `@anthropic-ai/sdk`-val, keretrendszer nélkül. Kell hozzájuk az `ANTHROPIC_API_KEY`.
2. `fazis-1` … `fazis-3` fájlok: a korábbi változat a Claude Agent SDK `query()` ciklusával. Megmaradtak összehasonlításnak, új munka nem ide kerül.
3. `fazis-4-agent-loop/`: önálló lecke saját `eszkozok.ts`, `riport.ts`, `adatok.ts` fájllal, megállási feltételekkel (körszám, idő, költségkeret), és a Claude Code-os tananyaggal (`.claude/` subagentek, skill, `/adr` parancs, `docs/adr/`, pre-commit figyelmeztetés). A részletek a mappa `README.md`-jében vannak.

Az öt szint egymásra épül, mindegyik egy új fogalmat hoz: sima hívás, egy kézzel futtatott eszköz, agent loop (`MAX_KOR`, `is_error`), beszélgetés memóriával és guardraillel, végül agent mint eszköz (a fő agent a kalkulátor-agentet és a riport-agentet hívja).

## A számolás rétegei

A képlet egy helyen él, minden nemzedék ugyanazt hívja:

- `capex-kalkulator.ts` és `roi-kalkulator.ts`: determinisztikus, tiszta függvények. Nem dobnak kivételt, `{ ok: true, … }` vagy `{ ok: false, hiba }` eredményt adnak. Hiányzó számnál nem találgatnak, megnevezik, mi hiányzik.
- `kalkulator-eszkozok.ts`: az eszköz határa a szintekhez. Itt van a két eszközleírás (`capex_szamol`, `roi_szamol`), a bemenet ellenőrzése, a guardrail (legfeljebb 24 hónap fejlesztés, átvett arány 0 és 1 között), és a riport szövegének kiszedése (`riportSzoveg`, `riportFigyelmeztetes`), amit az 5. szint és a `fazis-4-agent-loop/riport.ts` is használ. Hibánál kivételt dob, a ciklus ezt `is_error` eredményként küldi vissza a modellnek. Új számolás ide nem kerül.
- `fazis-4-agent-loop/eszkozok.ts`: ugyanez a határ a 4. fázishoz, a gyökér kalkulátoraira épül.

Az órai példa számai (megtérülés a 11. hónapban, 12 havi ROI 16%) a diákon is szerepelnek, és a `roi-kalkulator.test.ts` rögzíti őket. Ha a képlet változása ezeket elmozdítja, az a pakli és a `szemleltetes.html` átírását is jelenti.

## Naplózás

Két külön napló van, mindkettő a gitből kizárt `naplo/` mappába ír:

- `naplo.ts`: a `fazis-1` … `fazis-3` fájloké, futásonként egy JSON fájl a teljes kéréssel és válasszal.
- `jsonl-naplo.ts`: a 3., 4. és 5. szinté és a 4. fázisé, lépésenként egy JSON sor.

## Konvenciók, amik eltérnek a megszokottól

- A szint- és fázisfájlok felülről lefelé futó szkriptek: legfelső szintű kód, számozott `=== N. LÉPÉS ===` kimenettel. Ne szervezd őket osztályokba vagy közös segédmodulba, a fájlok közti ismétlés szándékos.
- Minden `N-…-monolog.ts` a párja másolata, bekapcsolt gondolkodással (`{ type: "adaptive", display: "summarized" }`) és a thinking blokk szürke kiírásával. Ha egy szintfájl logikája változik, a monológ párját is igazítani kell.
- A sima szinteken a gondolkodás ki van kapcsolva (`thinking: { type: "disabled" }`), mert a thinking token beleszámít a `max_tokens` keretbe, és a válasz szövege elfogyhat. A riport-hívásokon ugyanezért van kikapcsolva.
- A modell a `MODELL` környezeti változóból jön, alapértéke `claude-haiku-5-5`.
- Az azonosítók, a megjegyzések és a kimenet magyarul vannak. Az azonosítók ékezet nélküliek (`eszkozok`, `uzenetek`, `kor`), a változók kiírt típusannotációt kapnak.
- Az importok `.ts` kiterjesztéssel hivatkoznak (`allowImportingTsExtensions`). Mivel a Node csak törli a típusokat, futásidejű TypeScript-szintaxis (`enum`, konstruktorparaméter-tulajdonság, `namespace`) nem használható.
- Új `.ts` fájl akkor kerül a típusellenőrzésbe, ha a gyökérben vagy a `fazis-4-agent-loop/` alatt van (`tsconfig.json` `include`).
- A fázisfájlokban az `ÚJ:` megjegyzés jelöli, mi változott az előző fázishoz képest.

## Fájlok, amik nem kerülnek gitbe

`.env` (API-kulcs), `naplo/`, `.playwright-mcp/`, és a `SUGO.md` (előadói jegyzet helyi útvonalakkal). A `.env.example` a sablon.

## A fazis-4 Claude Code-os része

A `fazis-4-agent-loop/.claude/` tananyag, a Claude Code nem tölti be magától, mert csak a repó gyökerének `.claude` mappáját olvassa. Bekötni symlinkkel lehet, a lépések a mappa `README.md`-jében vannak. A pre-commit hook (`sh fazis-4-agent-loop/hookok/telepit.sh`) csak figyelmeztet nagy staged diffnél (legalább 80 sor vagy 8 fájl), a commitot nem állítja meg. A Claude Code hook (`.claude/settings.json`, `PreToolUse` a Bash-ra, `fazis-4-agent-loop/hookok/claude-hook.ts`) ugyanerre a méretre a Claude által indított commitot megállítja, ha nincs benne `docs/adr/` alatti fájl: ilyenkor ADR-t kell írni, vagy `ADR_NEM_KELL=1` előtaggal újra commitolni.
