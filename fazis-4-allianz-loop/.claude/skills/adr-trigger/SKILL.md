---
name: adr-trigger
description: Passzívan figyeli a beszélgetést. Akkor használd, amikor architekturális döntés születik (agent-határ, adatmodell, protokoll, perzisztencia, könyvtár- vagy futtatókörnyezet-választás), akkor is, ha senki nem kéri külön az ADR-t. Ne használd elírásra, átnevezésre, kommentre vagy kis hibajavításra. A skill adja az ADR sémát, és az írást az adr-iro subagentre bízza.
---

## Mikor szólalsz meg

Szólj, ha a beszélgetésben döntés született arról, hogyan épül a rendszer. Példák: két agent feladata szétválik, új tároló vagy protokoll kerül be, egy könyvtárat választunk egy másik helyett.

Ne szólj, ha a változás elírás, átnevezés, komment, formázás vagy egy meglévő képlet kis javítása. Ha bizonytalan vagy, kérdezz rá egy mondatban, és még ne indíts ADR-t.

## Mit csinálsz

1. Fogalmazd meg egy mondatban a döntést, a kontextust és a következményt, abból, ami a beszélgetésben elhangzott.
2. Az ADR fájlt ne te írd meg, és az `INDEX.md`-t ne te szerkeszd.
3. Bízd az `adr-iro` subagentre. Add át neki a címet, a kontextust, a döntést, a következményeket és a státuszt.
4. Keresésnél se nyisd sorban az ADR-eket. Az `adr-iro` először a `fazis-4-allianz-loop/docs/adr/INDEX.md` fájlt olvassa.

## ADR séma

Egy döntés egy fájl. Útvonal: `fazis-4-allianz-loop/docs/adr/NNNN-rovid-cim.md`.

```markdown
# ADR-NNNN: Cím

- Státusz: javasolt | elfogadott | elvetett | felülírva
- Dátum: ÉÉÉÉ-HH-NN
- Döntéshozók: ki mondta ki a döntést

## Kontextus

Mi a helyzet, milyen kényszer mellett döntünk. Röviden.

## Döntés

Mit választottunk.

## Következmények

Mi lesz könnyebb, mi lesz nehezebb. Amit nem tudunk, azt írjuk le, ne találjuk ki.
```

Az index egy táblázat a `fazis-4-allianz-loop/docs/adr/INDEX.md` fájlban. Oszlopok: Szám, Cím, Státusz, Dátum, Fájl. Új ADR-nél egy új sor kerül a táblázatba.
