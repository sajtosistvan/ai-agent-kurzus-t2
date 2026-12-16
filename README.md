# ROI-kalkulátor

Chat alapú megtérülésszámítás a cég saját folyamatadataira. Megmutatja, melyik folyamatot érdemes automatizálni, mennyibe kerül, és hányadik hónapban térül meg.

## Indítás

Kell hozzá: Node 22.18 vagy újabb, pnpm, Docker és egy Anthropic API-kulcs.

~~~
pnpm install
cp .env.example .env          # írd be az ANTHROPIC_API_KEY értékét
docker compose up -d --wait
pnpm db:setup
pnpm dev                      # http://localhost:3000
~~~

Próbáld ki: „Mennyi idő alatt térül meg a bejövő számlák rögzítésének automatizálása?”

## Hogyan működik

~~~
böngésző  ⇄  /api/chat  ⇄  orchestrator
                              ├─ folyamat_elemzo          → Postgres (query builder és csak olvasó SQL)
                              ├─ feltetelek_jovahagyasa   → űrlap a böngészőben
                              └─ roi_szamolo              → kalkulátor, mentés
~~~

| Mappa | Tartalom |
|---|---|
| `src/agents/` | agentenként `agent.ts`, `prompt.ts`, `tools/` |
| `src/kalkulator/` | a megtérülés képlete és a feltevések korlátai |
| `src/db/` | séma, migrációk, mintaadat, a két adatbázis-kapcsolat |
| `src/components/tools/` | eszközönként a megjelenítő komponensek |
| `evals/` | minőségmérés: esetek, futtató, legutóbbi riport |
| `.github/workflows/` | CI, eval, code review |
| `.claude/` | engedélyek és a commit előtti eval-őr |

## Debug

- **Terminál:** minden eszközhívás és modelllépés, agentenként színezve, idővel és tokenekkel. Kikapcsolás: `DEBUG_NAPLO=0`.
- **Böngésző:** a jobb oldali panelen a hívások bemenete és kimenete, a konzolon ugyanez állapotváltásonként.

## Minőségmérés és kiadás

`pnpm eval` lejátssza a rögzített eseteket a valódi agentekkel, és megírja az `evals/riport/legutobbi.md` riportot. A kiadás lépései: `docs/deploy.md`.
