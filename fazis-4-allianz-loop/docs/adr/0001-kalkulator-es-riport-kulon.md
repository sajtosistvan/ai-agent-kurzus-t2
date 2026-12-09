# ADR-0001: A kalkulátor és a riport külön hívás

- Státusz: elfogadott
- Dátum: 2026-12-09
- Döntéshozók: a 4. fázis tananyaga

## Kontextus

A 3. fázisban egy agent számol és ő írja meg a befektetési összefoglalót is. A ciklust az Agent SDK `query()` futtatja. A következő órán azt mutatjuk meg, mi történik, amikor a számolás és a szöveg két külön szerep.

## Döntés

A kalkulátor-agent csak a `capex_szamol` és a `roi_szamol` eszközöket kapja. A szöveges összefoglalót egy második modellhívás írja, eszköz nélkül, a kalkulátorok nyers JSON-jából. A képletek a repo gyökerének `capex-kalkulator.ts` és `roi-kalkulator.ts` fájljában maradnak.

## Következmények

A ciklus a `fazis-4-allianz-loop/agent-loop.ts` fájlban olvasható. A riport csak akkor fut, ha a `roi_szamol` sikeres eredményt adott. A második hívásnak saját kulcsa kell (`ANTHROPIC_API_KEY`), mert a Messages API-t közvetlenül hívjuk.
