# ADR-0002: UAT környezet a main ágról, az éles kiadás a production ágról

- Dátum: 2026-12-16
- Állapot: elfogadott

## Kontextus

Eddig csak éles (production) környezet volt a Railwayen. A változást kiadás előtt nem lehetett éles körülmények között kipróbálni, vagyis az első valódi próba maga a kiadás volt. Az éles web szolgáltatás nem volt GitHub-ághoz kötve.

## Döntés

Egy Railway-projektben két környezet van: `uat` és `production`. Mindkettőnek külön Postgres-adatbázisa, külön titkai és külön címe van.

- Az `uat` környezet a `main` ágat követi.
- Elfogadás után ugyanazt a commitot toljuk a `production` ágra, és az éles környezet ezt követi.
- Az UAT-on nincs `SMTP_URL`, ezért onnan levél nem megy ki.
- A `/api/health` végpont a környezet nevét is visszaadja, hogy egy pillantásra látszódjon, melyik környezetben vagyunk.

## Következmények

Könnyebb:
- Élesbe pontosan az a commit megy, amelyet elfogadtak.
- A kiadás előtt éles-szerű környezetben ki lehet próbálni a változást.
- Az UAT-on nem megy ki levél, így a próbák nem zavarnak valódi felhasználókat.

Nehezebb:
- Az éles kiadás külön lépés lesz: a `main` ágról a `production` ágra történő előreléptetés.
- A második adatbázis és a második szolgáltatás folyamatos költség.
- A titkokat két helyen kell karbantartani.

Ezután másképp:
- Az elfogadott commitot a `production` ágra kell tolni, nem új commitot készíteni az éleshez.
- Az UAT és az éles környezet ellenőrzésekor a `/api/health` válaszában a környezet nevét kell nézni.

## Elvetett alternatívák

- Külön `uat` ág, miközben a `main` az éles: a két ág szétcsúszhat, és nem biztos, hogy az megy élesbe, amit elfogadtak.
