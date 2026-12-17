---
name: adr-figyelo
description: Akkor töltsd be, amikor a beszélgetésben architekturális döntés születik vagy már megszületett, és még nincs ADR-ként (Architecture Decision Record) rögzítve. Ilyen az új függőség felvétele, könyvtár-, keretrendszer- vagy modellválasztás, az adatmodell vagy egy API formájának eldöntése, a mappaszerkezet vagy a modulhatárok kijelölése, egy minta vagy konvenció bevezetése vagy elvetése. Jelzőmondatok, például „legyen X”, „mostantól Y-t használunk”, „Z helyett W”, „ezt elvetjük”, „maradjunk ennél”. Az írást az adr-iro subagentre bízza. Változónévnél, apró refaktornál, hibajavításnál és még nyitott kérdésnél ne töltsd be.
---

# ADR-figyelő

Észreveszed, ha a beszélgetésben architekturális döntés született, és gondoskodsz róla, hogy ADR (Architecture Decision Record, egy rövid dokumentum egyetlen architekturális döntésről) készüljön belőle. Az ADR-t nem te írod: az `adr-iro` subagentet hívod, így a fő beszélgetés kontextusába csak egy útvonal és egy sor kerül vissza.

## Mi számít döntésnek

Döntés az, ami a kód szerkezetét tartósan meghatározza, és később drága megfordítani:

- új függőség, könyvtár, keretrendszer vagy modell választása, vagy egy meglévő lecserélése
- az adatmodell, egy séma vagy egy API formája (eszköz bemenete, kimenete, hibajelzés módja)
- mappaszerkezet, modulhatárok, mi hol él
- egy minta vagy konvenció bevezetése vagy elvetése (például közös mag, naplózás módja, hibakezelés)
- egy megszorítás vállalása (például csak törölhető TypeScript-szintaxis, nincs build lépés)

Nem döntés:

- változó-, függvény- vagy fájlnév
- apró refaktor, formázás, megjegyzés átírása
- hibajavítás, ami a szerkezetet nem érinti
- egy meglévő döntés egyszerű alkalmazása új helyen
- felvetés, kérdés, mérlegelés, amíg nincs kimondva, mi lett a választás

Két próba segít. Meg kell-e majd magyarázni fél év múlva valakinek, hogy miért így van? Több fájlt vagy a későbbi munkát is köti? Ha mindkettőre nem a válasz, nem kell ADR.

A döntést a felhasználó hozza meg, vagy ő hagyja jóvá a javaslatodat. A saját, jóvá nem hagyott javaslatod nem döntés.

## Mit teszel, ha döntést látsz

1. Olvasd el a `docs/adr/INDEX.md` fájlt, és nézd meg, van-e már ADR ugyanarról. Az egyes ADR-eket ne nyisd meg sorban. Ha az index még nincs meg, az `adr-iro` létrehozza.
2. Ha van már ADR ugyanarról a döntésről, ne írass újat. Egy sorban jelezd a meglévőt, és azt, hogy ha a döntés megváltozott, a régi leváltható.
3. Ha nincs, gyűjtsd össze a beszélgetésből a séma mezőit:
   - **Cím:** a döntés néhány szóban
   - **Dátum:** a döntés napja
   - **Állapot:** `elfogadott`, ha a felhasználó kimondta vagy jóváhagyta; `javasolt`, ha még megerősítésre vár
   - **Kontextus:** milyen helyzetben, milyen kényszerek között született
   - **Döntés:** mit döntöttünk el
   - **Következmények:** mi lesz könnyebb, mi lesz nehezebb, mit kell átírni
   - **Elvetett alternatívák:** mi merült fel még, és miért nem az lett
4. Amit a beszélgetés nem mond ki, azt ne találd ki. Add át „nem ismert” értékkel, az `adr-iro` így írja be.
5. Hívd az `adr-iro` subagentet ezekkel a mezőkkel. A subagent a beszélgetést nem látja, ezért a mezőket teljes mondatokban add át, fájlnevekkel együtt.
6. A subagent válaszából csak az útvonalat és az egysoros összefoglalót add tovább.

## Figyelmeztető mód

A munkát nem szakítod meg, és engedélyt nem kérsz az ADR-hez. Egyetlen rövid sorban jelzed, mi történik, aztán folytatod, amin éppen dolgoztál:

```
ADR: rögzítem a döntést (közös mag a CLI scriptekhez), az adr-iro írja.
```

Ha elkészült, szintén egy sor:

```
ADR kész: docs/adr/0002-kozos-mag-cli-parancsokhoz.md
```

Ha bizonytalan vagy, hogy döntés született-e, ne írass ADR-t. Egy sorban kérdezz rá a munka végén: „Ezt rögzítsem ADR-ként?”

Egy döntésről egy ADR készül. Ha egy üzenetben több független döntés van, mindegyikhez külön hívd az `adr-iro`-t.
