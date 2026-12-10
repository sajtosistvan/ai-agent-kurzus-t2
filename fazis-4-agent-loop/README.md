# 4. fázis: amikor egy agent nem elég

A 3. fázis egy agent. Az Agent SDK `query()` ciklusa hívja a modellt, és ugyanaz az agent írja meg a számok utáni összefoglalót.

Ebben a mappában a ciklus ki van írva. A számolás és az összefoglaló két külön hívás. Az eszközök, a demóadatok és a ciklus három fájl.

## Mi fut le

1. A kalkulátor-agent megkapja a `capex_szamol` és a `roi_szamol` eszközöket. A képlet a repo gyökerének kalkulátoraiban van.
2. A ciklus addig megy, amíg a modell nem kér több eszközt, vagy el nem ér egy megállási feltételt: körszám, idő, költségkeret.
3. Ha a `roi_szamol` sikeres eredményt adott, egy második hívás írja a szöveges összefoglalót. Eszközt nem kap, csak a nyers JSON-t. Ezen a híváson a gondolkodás ki van kapcsolva: a Haiku 5.5 alapból gondolkodik, és az arra elköltött token beleszámít a `max_tokens` keretbe. Ha a keret így is elfogy, vagy szöveg nem jön, a ciklus `[GUARDRAIL]` sort ír.
4. Ha hiányzik egy szám, a kalkulátor visszakérdez, és a riport-hívás kimarad.

A terminálon ezek a címkék jönnek: `[TE]`, `[AGENT LOOP]`, `[KALKULÁTOR]`, `[ESZKÖZ]`, `[RIPORT]`, `[GUARDRAIL]`, `[KÉSZ]`, `[NAPLÓ]`.

## Fájlok

| Fájl | Szerepe |
| --- | --- |
| `adatok.ts` | minta-kérdés, megállási számok, demó-ár |
| `eszkozok.ts` | a két eszköz leírása és a futtatásuk |
| `riport.ts` | mikor kell riport, és milyen JSON megy a második hívásnak |
| `agent-loop.ts` | a ciklus, aztán a riport-hívás |
| `.claude/agents/` | `adr-iro` (Haiku) és `riport-agent` |
| `.claude/skills/adr-trigger/` | észreveszi a döntést, megadja az ADR sémát, az írást az `adr-iro`-ra bízza |
| `.claude/commands/adr.md` | `/adr` parancs ugyanerre |
| `docs/adr/` | az ADR-ek és az `INDEX.md`. Kereséskor először az indexet olvasd |
| `hookok/` | pre-commit WARNING, ha a staged diff nagy, és a Claude Code hook, ami nagy diffnél ADR nélkül megállítja Claude commitját |

## Indítás

A repo gyökeréből:

```bash
pnpm fazis4
```

Saját kérdéssel: `pnpm fazis4 "Ide írd a folyamat leírását"`. Üres sorral lépsz ki.

A 4. fázis a Messages API-t hívja közvetlenül, ezért kell az `ANTHROPIC_API_KEY`. Másold le a gyökér `.env.example` fájlt `.env` néven, és írd be a kulcsot. A `.env` nem kerül gitbe. A modell a `MODELL` környezeti változóból jön, alapértéke `claude-haiku-5-5`.

A minta-kérdésben minden szám megvan, így egy futásban látszik a capex, a ROI és a riport. Ha egy számot kihagysz, a kalkulátor visszakérdez.

A részletes napló a gyökér `naplo/` mappájába kerül, futásonként egy JSONL fájl. A mappa a `.gitignore`-ban van.

## Claude Code

A `.claude` mappa ennek a leckének a subagentje, skillje és parancsa, ugyanabban a formában, ahogy a kurzus repóban. A Claude Code a repo gyökerének `.claude` mappáját tölti be. Ha onnan akarod hívni:

```bash
mkdir -p .claude
ln -sfn ../fazis-4-agent-loop/.claude/agents .claude/agents
ln -sfn ../fazis-4-agent-loop/.claude/skills .claude/skills
ln -sfn ../fazis-4-agent-loop/.claude/commands .claude/commands
```

Az `adr-trigger` skill akkor szólal meg, amikor a beszélgetésben architekturális döntés születik. A fájlt az `adr-iro` subagent írja a `docs/adr/` mappába, és frissíti az `INDEX.md`-t. A `riport-agent` ugyanazt a szöveges összefoglalót írja, mint a ciklus második hívása.

## Claude Code hook

Ugyanez a szabály Claude-ra is figyel. A repo gyökerének `.claude/settings.json` fájljában egy `PreToolUse` hook minden Bash-parancs előtt lefuttatja a `hookok/claude-hook.ts`-t. Ha a parancs `git commit`, a diff nagy (legalább 80 sor vagy 8 fájl), és nincs benne `docs/adr/` alatti fájl, a hook egyszer megállítja a commitot. Az indoklást Claude kapja meg: megnézi, született-e döntés, és ha igen, az `adr-iro` megírja az ADR-t, ami így még ugyanabba a commitba kerül. Ha nem kell ADR, Claude elmondja, miért, és `ADR_NEM_KELL=1 git commit …` paranccsal commitol újra.

A git hook a kézi commitokat figyeli, a Claude Code hook a Claude által indítottakat. A diff méretét mindkettő ugyanazzal a függvénnyel méri (`adr-figyelmeztetes.ts`). A hook az indítás után a `/hooks` menüben látszik.

## Git hook

A hook csak figyelmeztet. Nagy staged diffnél (legalább 80 sor, vagy legalább 8 fájl) egy `WARNING` sort ír, hogy kellhet ADR. A commit létrejön.

Telepítés a repo gyökeréből, egyszer:

```bash
sh fazis-4-agent-loop/hookok/telepit.sh
```

## Tesztek

A repo gyökeréből: `pnpm test`. A mappa tesztjei a kalkulátor-hívást, a riportcsomagot, a demó-árat és a diff-figyelmeztetést nézik. Modellhívás nincs bennük.
