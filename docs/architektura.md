# ROI-agent a Vercel AI SDK-val: architektúra terv

A követelmények a `brs.md`-ben vannak, a kódstílus az `ai-sdk/CLAUDE.md`-ben.

## Fájlok

Két új fájl készül, mindkettő az `ai-sdk/` mappában:

| Fájl | Mit tartalmaz |
|---|---|
| `ai-sdk/eszkozok.ts` | a két eszköz: `capex_szamol` és `roi_szamol`, `tool()` hívással, zod sémával, a guardraillel |
| `ai-sdk/roi-agent.ts` | a rendszerprompt, a beszélgetés ciklusa, a `streamText` hívás, a kiírás |

Indítás: `pnpm ai-sdk` (a parancs már benne van a `package.json`-ban).

## Amit a meglévő kódból használunk

Semmit nem írunk újra, a közös magot importáljuk:

- `../capex-kalkulator.ts`: `capexSzamol(fejlesztes_honap)`
- `../roi-kalkulator.ts`: `roiSzamol(bemenet)`, a `RoiBemenet` típus és a `METRIKAK`
- `../kalkulator-eszkozok.ts`: csak a `MAX_FEJLESZTES_HONAP` állandó
- `../terminal.ts`: `beker`, `kilepes`, `zar`

A két kalkulátor nem dob kivételt: `{ ok: true, … }` vagy `{ ok: false, hiba }` eredményt ad. Az eszköz `execute` függvénye ezt az objektumot adja vissza a modellnek.

## Adatfolyam

~~~
terminál (beker)
   │ a felhasználó kérdése
   ▼
uzenetek lista  ──►  streamText(model, instructions, messages, tools, stopWhen)
                         │
                         ├─► tool call: capex_szamol ──► capexSzamol() ──► eredmény vissza a modellnek
                         ├─► tool call: roi_szamol   ──► roiSzamol()   ──► eredmény vissza a modellnek
                         ▼
                     streamelt szöveg  ──►  terminál
   ▲                                          │
   └──── a válasz üzenetei az uzenetek listába ┘
~~~

## A két eszköz

- `capex_szamol`: bemenet `fejlesztes_honap` (szám). Guardrail: 1 és `MAX_FEJLESZTES_HONAP` (24) között.
- `roi_szamol`: bemenet a `RoiBemenet` mezői: `metrika` (`megterules_ido`, `roi_12_havi`, `netto_haszon`), `ora_koltseg_ft`, `perc_per_tranzakcio`, `tranzakcio_per_ho`, `atvett_arany`, `ai_koltseg_per_ho_ft`, `egyszeri_koltseg_ft`, `fejlesztes_honap`, `felfutas_honap`. A számok lehetnek `null` értékűek, ha a felhasználó nem adta meg: ilyenkor a kalkulátor megnevezi, mi hiányzik. Guardrail: az `atvett_arany` 0 és 1 között, a `fejlesztes_honap` legfeljebb 24.

A guardrail a zod sémában él (`min`, `max`), így a hibás bemenet el sem jut a számolásig, a modell pedig hibaüzenetet kap, és javíthat.

## Az agent

- Modell: `anthropic(MODELL)` az `@ai-sdk/anthropic` csomagból. A `MODELL` környezeti változó, alapértéke `claude-haiku-5-5`. A kulcs az `ANTHROPIC_API_KEY`, a `.env`-ből.
- Rendszerprompt: ugyanaz a szöveg, mint a `3-agent-loop.ts`-ben.
- Megállás: `stopWhen: isStepCount(8)`.
- Kiírás: a teljes eseményfolyamból (`stream`) a szöveg darabjai sortörés nélkül, az eszközhívás és az eredménye külön sorban, `[ESZKÖZ]` jelöléssel.
- Memória: egy `uzenetek` lista a cikluson kívül. Minden kör végén a válasz üzenetei hozzáadódnak.

## Verziók

`ai` 7.1.5, `@ai-sdk/anthropic` 4.0.120, `zod` 4.6.7. Már telepítve vannak. A 7-es AI SDK nevei eltérnek a régebbi példáktól: `system` helyett `instructions`, `stepCountIs` helyett `isStepCount`, `fullStream` helyett `stream`.

## Célszerkezet később (ma nem építjük)

A repó most lapos. Amikor a webes felület megérkezik, monorepo lesz belőle pnpm workspace-szel:

~~~
packages/kalkulator    a tiszta számolás (capex, roi)
apps/cli-kezi          a hat kézzel írt szint
apps/cli-ai-sdk        a mai kód
apps/web               a webes felület (5. alkalom)
~~~

Az Nx akkor jön, amikor már több alkalmazás és CI van: csak azt építi és ellenőrzi, amit a változás érint. Erről a döntésről ADR készül.
