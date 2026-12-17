# ADR-0003: Vercel AI SDK-s összehasonlító változat a ROI-agenthez

- Dátum: 2026-12-14
- Állapot: elfogadott

## Kontextus

A repó oktatási demó a robot_dreams AI agent kurzus 2. turnusához. A hat kézzel írt szint közvetlenül a Messages API-t hívja az @anthropic-ai/sdk-val, keretrendszer nélkül. A hallgatóknak látniuk kell, mit vesz le egy keretrendszer a kézi kódról. Ezért ugyanaz az agent keretrendszerrel is elkészül, hogy sorról sorra összevethető legyen. Az agent a 3., 4. és 6. szint tudását egyesíti: agent loop két eszközzel, több körös beszélgetés memóriával, streaming.

A követelményeket a docs/brs.md, a tervet a docs/architektura.md, a mappa konvencióit az ai-sdk/CLAUDE.md rögzíti.

## Döntés

A ROI-agent keretrendszeres, összehasonlító változata a Vercel AI SDK-val készül, az ai-sdk/ mappában, két fájlban: ai-sdk/eszkozok.ts és ai-sdk/roi-agent.ts. Indítása: pnpm ai-sdk. A függőségek: ai 7.1.5, @ai-sdk/anthropic 4.0.120, zod 4.6.7.

Részdöntések:

1. A számolás nem íródik újra. Az ai-sdk/ fájlok a gyökér capex-kalkulator.ts és roi-kalkulator.ts függvényeit importálják.
2. A guardrail (fejlesztés 1 és 24 hónap között, átvett arány 0 fölött és legfeljebb 1) a zod sémában él, magyar hibaüzenettel. Így a hibás bemenet nem jut el a számolásig, a hiba eszközhibaként megy vissza a modellnek.
3. A megállás stopWhen: isStepCount(8).
4. A rendszerprompt szó szerint a 3-agent-loop.ts szövege.
5. Ebben a mappában nincs teszt és nincs fájlnapló, mert a BRS ezt kizárja.

## Következmények

Könnyebb lesz: a két változat sorról sorra összevethető, a hallgató látja, mit vesz le a keretrendszer.

Nehezebb lesz: három új függőség kerül a repóba (ai, @ai-sdk/anthropic, zod).

- A guardrail szabálya két helyen él: a kalkulator-eszkozok.ts kézi ellenőrzésében és az ai-sdk zod sémájában. Közös csak a MAX_FEJLESZTES_HONAP állandó, a szabályt tehát mindkét helyen kell karbantartani.
- A séma a határokat a modellnek is elküldi, ezért a modell a határon kívüli értékkel jellemzően nem hívja az eszközt. Éles futásban 30 hónapra hívás nélkül utasított el. A kódbeli elutasítás ágát szimulált modellel ellenőriztük.
- A 7-es AI SDK nevei eltérnek a régebbi példáktól (instructions, isStepCount, stream). Régebbi példából átvételkor ezt figyelembe kell venni.
- A 46 meglévő teszt változatlanul zöld. Az órai elfogadási számok (CAPEX 2 400 000 Ft, megtérülés a 11. hónapban, 12 havi ROI 16%) éles futásban kijöttek.

## Elvetett alternatívák

- Csak a kézi ciklus marad, keretrendszeres változat nélkül. Elvetve: nem mutatná meg az összevetést.
- A Claude Agent SDK query() ciklusa. Elvetve: a fazis-1 ... fazis-3 fájlok már ezt mutatják, és az 5. alkalom webes felületéhez az AI SDK illik.
- A guardrail az execute függvényben, kivétel dobásával. Elvetve: ez közelebb állna a kézi változathoz, de nem mutatná meg, hogy a séma maga is kényszerít.
