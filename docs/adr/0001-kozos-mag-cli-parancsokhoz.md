# ADR-0001: Közös mag a CLI parancsok scriptjeihez

- Dátum: 2026-12-09
- Állapot: elfogadott

## Kontextus

A repó oktatási demó, egy ROI-kalkulátor agent. Minden CLI parancs (a package.json "szintN", "szintN:monolog" és "fazisN" parancsai) mögött egy önálló, felülről lefelé futó script áll: 1-kerdes-valasz.ts ... 5-alagent-riport.ts, ezek monolog párjai, valamint fazis-1 ... fazis-3 és fazis-4-agent-loop/agent-loop.ts.

Ezek a scriptek ma külön-külön megismétlik ugyanazokat a lépéseket: a kérdés beolvasása a parancssorból, az ANTHROPIC_API_KEY ellenőrzése, a kliens létrehozása, a MODELL környezeti változó kezelése, a számozott lépések kiírása és a napló megnyitása. A monolog változatok a párjuk másolatai. Az ismétlés eddig szándékos konvenció volt, hogy minden fájl önmagában olvasható legyen.

A döntést Sajtos István, a repó gazdája hozta.

## Döntés

A CLI parancsokra válaszoló scriptek (a fent felsorolt "szintN", "szintN:monolog" és "fazisN" parancsok mögötti .ts fájlok) közös magot kapnak. A jövőben létrejövő új parancsok ezen a közös magon alapulnak.

A döntés részletei, a döntéshozó 2026-12-09-i válaszai alapján:

1. A meglévő scriptek is átállnak a közös magra, nem csak az újak: a szint 1-5 fájlok, a monolog párjaik, a fazis-1 ... fazis-3 fájlok és a fazis-4-agent-loop/agent-loop.ts.
2. A közös mag helye a repó gyökerében, a cli-mag.ts fájlban, a többi közös fájl (kalkulator-eszkozok.ts, jsonl-naplo.ts, terminal.ts) mellett. A tsconfig.json include mintája (*.ts) így változtatás nélkül lefedi. A tesztje: cli-mag.test.ts.
3. A közös mag tartalma csak a parancssori keret, vagyis ami minden scriptben ugyanaz és nem az óra tárgya:
   - a kérdés beolvasása a parancssori argumentumból, alapértelmezett kérdéssel;
   - az ANTHROPIC_API_KEY ellenőrzése, a hiányzó kulcs üzenete és a kliens létrehozása;
   - a MODELL környezeti változó és az alapértéke (claude-haiku-5-5);
   - a számozott lépések fejlécének kiírása (=== N. CÍM ===);
   - a válasz szövegblokkjainak kiírása, üres válasznál [GUARDRAIL] sorral;
   - a belső monológ (thinking blokk) szürke kiírása, ami ma öt monolog fájlban ismétlődik;
   - a napló megnyitása és a terminálról olvasás egy helyről elérve (a jsonl-naplo.ts és a terminal.ts ide kerül vagy innen exportálódik).
4. Nem kerül a közös magba, a scriptekben marad kiírva: a rendszerprompt, az eszközlista, a modellhívás (messages.create), az agent loop ciklusa, az eszköz lefuttatása és az is_error visszaküldése, a MAX_KOR. Ezek az óra tárgyai, a hallgatónak a fájlban kell látnia őket.

A megvalósítás még nem kezdődött el. Ez az ADR csak a döntést rögzíti.

## Következmények

Könnyebb lesz: az új parancsok scriptjei a közös magot használják, nem másolják a közös lépéseket.

Nehezebb lesz: a repó CLAUDE.md-jében rögzített konvenció szerint a szintfájlokat nem szervezzük közös segédmodulba, és az ismétlés szándékos. Ez az átállás után sem az új, sem a meglévő scriptekre nem érvényes, ezért a CLAUDE.md-t és a README fájllistáját a megvalósításkor ehhez kell igazítani.

A változások után:
- A szintfájlok rövidebbek lesznek, és csak az marad bennük, amit az adott szint tanít.
- A hallgatónak egy fájllal többet kell megnyitnia, ha a keretet is érteni akarja; a scriptek fejlécében ezt jelezni kell.
- A monolog változatok a párjuktól már csak a gondolkodás beállításában és a monológ kiírásában térnek el.
- Az átállás után minden parancs kimenete ugyanaz marad, mint előtte; ezt a megvalósításkor ellenőrizni kell.

## Elvetett alternatívák

- Csak az új parancsok épülnek a közös magra, a meglévő szintfájlok önállóak maradnak. Elvetve: a döntéshozó az egységes szerkezetet választotta, két párhuzamos minta helyett.
- Az agent loop és az eszközfuttatás is a közös magba kerül. Elvetve: éppen ezeket tanítja a 2-5. szint, a közös mag elrejtené őket.
- A közös mag külön mappában (például lib/). Elvetve: a repó lapos szerkezetű, a közös fájlok a gyökérben vannak, és a tsconfig include mintája is erre épül.
