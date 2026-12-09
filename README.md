# ROI-kalkulátor agent öt fázisban

Szemléltető appok a 2. órához. Öt rövid fájl, mindegyik az előzőre épül, felülről lefelé olvasható, és a terminálba kiírja, ki mit csinál éppen (`[TE]`, `[AGENT LOOP]`, `[MODELL]`, `[ESZKÖZ]`).

| Fázis | Fájl | Mit mutat | Indítás |
|---|---|---|---|
| 1. | `fazis-1-kerdes-valasz.ts` | kérdés, válasz | `pnpm fazis1` |
| 2/a | `fazis-2a-visszakerdezes.ts` | kérdés, visszakérdezés, válasz: több körös beszélgetés | `pnpm fazis2a` |
| 2/b | `fazis-2b-capex.ts` | kérdés, eszközhasználat, válasz: egy egyszerű eszköz, a CAPEX kalkulátor | `pnpm fazis2b` |
| 2/c | `fazis-2c-teljes-roi.ts` | két eszköz egymás után: CAPEX, majd a teljes hard ROI | `pnpm fazis2c` |
| 3. | `fazis-3-roi-agent.ts` | hiányzó számnál visszakérdez, utána számoltat | `pnpm fazis3` |

A fázisfájlokban az `ÚJ:` megjegyzés jelöli, mi változott az előzőhöz képest.

A következő óra anyaga a [`fazis-4-allianz-loop/`](fazis-4-allianz-loop/README.md) mappában van: a ciklus ki van írva, a számolás és a szöveges összefoglaló két külön hívás. Indítás: `pnpm fazis4`.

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

## Indulás

1. Node 22.18 vagy újabb és pnpm kell.
2. `pnpm install`
3. Ha be vagy lépve a Claude Code-ba, kész vagy: az appok azzal a belépéssel futnak. API-kulccsal is mennek: másold le a `.env.example` fájlt `.env` néven, és írd be a kulcsot.
4. `pnpm fazis1`

A több körös fázisokban (2/a és 3.) üres sorral lépsz ki. Saját kérdés: `pnpm fazis3 "Ide írd a folyamat leírását"`

## Mit érdemes kipróbálni

- 2/a: adj meg mindent az első kérdésben, és nézd meg, hogy így nem kérdez vissza.
- 2/b: írd át a `HAVI_FEJLESZTESI_KOLTSEG_FT` értékét a `capex-kalkulator.ts` fájlban, és futtasd újra.
- 2/c: figyeld meg, hogy az első eszköz eredménye a második bemenete lesz, és melyik metrikát választja a modell.
- 3.: a válasz után kérdezz tovább: „És ha csak az 50 százalékát veszi át?” vagy „Mennyit hoz ez havonta?” A második kérdésnél a kapcsoló átáll.
- Írj át egy képletet a `roi-kalkulator.ts` fájlban, és futtasd a `pnpm test` parancsot.

Ez szemléltető kód: nincs benne hibakezelés és naplózás fájlba. Ezek a későbbi órákon jönnek.
