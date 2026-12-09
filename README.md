# ROI-kalkulátor agent, öt szinten

Parancssori ROI-agent, öt szinten. Minden szint egy önálló fájl, felülről lefelé olvasható. Nincs benne osztály vagy keretrendszer: az Anthropic SDK és sima függvények. A számolás a `capex-kalkulator.ts` és a `roi-kalkulator.ts` fájlban van, az eszköz határa a `kalkulator-eszkozok.ts`-ben.

| Fájl | Mit mutat | Indítás |
|---|---|---|
| `1-kerdes-valasz.ts` | Egy sima modellhívás. Kalkulátor nélkül a modell bevallja, hogy nem tud számolni. | `pnpm szint1` |
| `2-egy-eszkoz.ts` | Egy eszköz (`capex_szamol`), kézzel lefuttatva: a modell kér, mi futtatjuk, visszaküldjük. Két hívás, ciklus nélkül. | `pnpm szint2` |
| `3-agent-loop.ts` | Az agent loop: `capex_szamol`, aztán `roi_szamol`. `MAX_KOR`, `is_error`, JSONL napló. | `pnpm szint3` |
| `4-beszelgetes.ts` | Interaktív beszélgetés memóriával, visszakérdezéssel és guardraillel (legfeljebb 24 hónap, átvett arány 0 és 1 között). | `pnpm szint4` |
| `5-alagent-riport.ts` | Agent mint eszköz: a fő agent meghívja a kalkulátor-agentet, majd a riport-agentet. | `pnpm szint5` |

A belső monológ változatok ugyanazt futtatják, és a thinking blokkot szürkén, `💭 belső monológ` címkével kiírják. A Haiku 5.5 összefoglalót ad, nyers gondolatmenetet nem. A sima szinteken a gondolkodás ki van kapcsolva, hogy a `max_tokens` keret a válaszé legyen.

| Fájl | Indítás |
|---|---|
| `1-kerdes-valasz-monolog.ts` | `pnpm szint1:monolog` |
| `2-egy-eszkoz-monolog.ts` | `pnpm szint2:monolog` |
| `3-agent-loop-monolog.ts` | `pnpm szint3:monolog` |
| `4-beszelgetes-monolog.ts` | `pnpm szint4:monolog` |
| `5-alagent-riport-monolog.ts` | `pnpm szint5:monolog` |

## Indulás

1. Node 22.18 vagy újabb és pnpm kell.
2. `pnpm install`
3. Másold le a `.env.example` fájlt `.env` néven, és írd be az `ANTHROPIC_API_KEY` kulcsot. A `.env` nem kerül gitbe.
4. `pnpm szint1`

Saját kérdés: `pnpm szint3 -- "Ide írd a folyamat leírását"`. A 4. szinten üres sorral vagy a `vége` szóval lépsz ki.

Típusok: `pnpm typecheck`. Tesztek: `pnpm test`.

## Hogyan olvasd

A szint fájl felülről lefelé fut. A kimenet számozott lépésekre van bontva (`=== 1. PROMPT ===`, `=== 2. HÍVÁS ===`, eszköz, válasz). Az 5. szinten a belső ciklus sorai be vannak húzva.

## Korábbi fázisok

A `fazis-1` … `fazis-3` fájlok megmaradtak, az Agent SDK-s változatról. Indítás: `pnpm fazis1` … `pnpm fazis3`. A `fazis-4-agent-loop/` mappa a kiírt ciklus, a `.claude/` subagentek, az ADR-ek és a pre-commit figyelmeztetés. Hook: `sh fazis-4-agent-loop/hookok/telepit.sh`.

Szemléltető appok a 2. órához. A fázisfájlok felülről lefelé olvashatók, és a terminálba kiírják, ki mit csinál éppen (`[TE]`, `[AGENT LOOP]`, `[MODELL]`, `[ESZKÖZ]`).

| Fázis | Fájl | Mit mutat | Indítás |
|---|---|---|---|
| 1. | `fazis-1-kerdes-valasz.ts` | kérdés, válasz | `pnpm fazis1` |
| 2/a | `fazis-2a-visszakerdezes.ts` | kérdés, visszakérdezés, válasz: több körös beszélgetés | `pnpm fazis2a` |
| 2/b | `fazis-2b-capex.ts` | kérdés, eszközhasználat, válasz: egy egyszerű eszköz, a CAPEX kalkulátor | `pnpm fazis2b` |
| 2/c | `fazis-2c-teljes-roi.ts` | két eszköz egymás után: CAPEX, majd a teljes hard ROI | `pnpm fazis2c` |
| 3. | `fazis-3-roi-agent.ts` | hiányzó számnál visszakérdez, utána számoltat | `pnpm fazis3` |

A fázisfájlokban az `ÚJ:` megjegyzés jelöli, mi változott az előzőhöz képest.

A következő óra anyaga a [`fazis-4-agent-loop/`](fazis-4-agent-loop/README.md) mappában van: a ciklus ki van írva, a számolás és a szöveges összefoglaló két külön hívás. Indítás: `pnpm fazis4`.

Közös fájlok:

- `capex-kalkulator.ts`: a legegyszerűbb eszköz. A fejlesztés hosszát megszorozza a kódba égetett havi fejlesztési költséggel (800 000 Ft).
- `roi-kalkulator.ts`: a determinisztikus hard ROI kalkulátor. Sima függvény, hiányzó számnál nem találgat. Tesztje: `pnpm test`.
- `naplo.ts`: részletes napló minden LLM hívásról, JSON fájlba, a `naplo/` mappába. Futásonként egy fájl készül.
- `terminal.ts`: egy sor beolvasása a terminálból.
- `szemleltetes.html`: az öt fázis lépésről lépésre, ábrán. Böngészőben nyílik, nyilakkal lapozható.

## A ROI kalkulátor kapcsolója

A `roi_szamol` eszköz bemenete két részből áll:

- `metrika`: kapcsoló, amit az agent maga állít be a kérdésed alapján. Három állása van: `megterules_ido` (a projekt indulásától hány hónap alatt térül meg), `roi_12_havi` (az első év megtérülése százalékban), `netto_haszon` (havi nettó haszon forintban).
- nyolc szám: óraköltség, perc egy tranzakcióra, havi darabszám, átvett arány, havi AI-költség (OPEX), egyszeri költség (CAPEX, ezt a `capex_szamol` eszköz adja), a fejlesztés hossza hónapban, a felfutás hossza hónapban. Ezeket az agent csak beírja abból, amit te megadtál.

A kalkulátor három lépésben számol: AS IS (mennyibe kerül ma), TO BE (mennyibe kerül az agenttel), és időben, hónapról hónapra (előbb a fejlesztés, utána a hatás fokozatos felfutása). Az órai példán a megtérülés így a 11. hónapra esik, ahogy a break-even dián.

Egy hívás egy mutatót ad vissza a levezetéssel együtt. Ha a válaszhoz több mutató kell, az agent többször hívja az eszközt.

A több körös fázisokban (2/a és 3.) üres sorral lépsz ki. Saját kérdés: `pnpm fazis3 "Ide írd a folyamat leírását"`
