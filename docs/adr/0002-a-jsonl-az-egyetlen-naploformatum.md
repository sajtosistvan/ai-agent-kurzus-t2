# ADR-0002: A JSONL az egyetlen naplóformátum

- Dátum: 2026-12-09
- Állapot: elfogadott

## Kontextus

A repóban ma két külön napló él. Mindkettő a gitből kizárt naplo/ mappába ír.

- A naplo.ts a fazis-1 ... fazis-3 fájloké: fazis-1-kerdes-valasz.ts, fazis-2a-visszakerdezes.ts, fazis-2b-capex.ts, fazis-2c-teljes-roi.ts, fazis-3-roi-agent.ts. Futásonként egy JSON fájlt ír. A naplo.ts-nek saját tesztje van (naplo.test.ts).
- A jsonl-naplo.ts a 3., 4. és 5. szint fájljaié és a monolog párjaiké. Lépésenként egy JSON sort fűz egy .jsonl fájlhoz.

A döntést Sajtos István, a repó gazdája hozta.

## Döntés

A naplózásnál a JSONL formátum marad az egyetlen. A futásonként egy JSON fájlt író naplo.ts-t kivezetjük. A fazis-1 ... fazis-3 fájlok is a jsonl-naplo.ts-t használják majd.

A megvalósítás még nem kezdődött el, ez az ADR csak a döntést rögzíti.

## Következmények

Nem ismert.

## Elvetett alternatívák

Nem ismert.
