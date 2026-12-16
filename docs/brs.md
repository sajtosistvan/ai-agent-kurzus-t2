# ROI-kalkulátor: üzleti követelmények

Ez a dokumentum azt írja le, mit kér az üzlet. A megvalósítás módját az `architektura.md` adja.

## Cél

Az üzleti vezető beszélgetve megtudja, melyik folyamatát érdemes AI-jal automatizálni, mennyibe kerül, és hányadik hónapban térül meg. A számítás a cég saját folyamatadataira épül, és minden szám visszakövethető.

## Kiinduló helyzet

A Kőris Könyvelőiroda felmérte a folyamatait: milyen lépésekből állnak, ki végzi őket, mennyi ideig tartanak, és mennyibe kerül egy munkaóra. Az adatok ma táblázatokban vannak. Egy megtérülési számítás fél napos manuális munka, és a feltevések nem látszanak benne.

## Felhasználók

| Ki | Mit akar |
|---|---|
| Ügyvezető | dönteni arról, melyik folyamattal kezdjenek |
| Folyamatgazda | ellenőrizni, hogy a saját folyamata jól szerepel-e, és kipróbálni más feltevéseket |

## Adatok

| Adat | Tartalom |
|---|---|
| Munkakörök | megnevezés, létszám (FTE), teljes óraköltség |
| Folyamatok | megnevezés, terület, havi darabszám, folyamatgazda |
| Folyamatlépések | sorrend, megnevezés, munkakör, percek, az automatizálható arány |
| ROI-számítások | a jóváhagyott feltevések, az eredmény és a dátum |

A felmérés legalább 6 folyamatot, 5 munkakört és folyamatonként 3–6 lépést tartalmaz. Kitalált mintaadat.

## Funkciók

1. **Folyamatok áttekintése.** A felhasználó listát kér, szűrhet területre, rendezhet havi költség szerint.
2. **Egy folyamat mai állapota (AS IS).** Lépésenként látszik, ki végzi, mennyi ideig, és mennyibe kerül havonta.
3. **Szabad elemzői kérdés.** A felhasználó olyat is kérdezhet, amire nincs kész nézet, például: „Melyik munkakör tölti a legtöbb időt automatizálható lépésekkel?” A válasz mellett látszik a lefuttatott lekérdezés.
4. **Feltevések jóváhagyása.** Számolás előtt a rendszer űrlapon mutatja a feltevéseket. A felhasználó átírhatja őket, és csak a jóváhagyása után indul a számítás.
5. **Megtérülés.** Egyszeri költség (CAPEX), havi nettó haszon, megtérülési hónap és 12 havi ROI, hónapról hónapra ábrázolva, levezetéssel.
6. **Mentés.** A jóváhagyott feltevésekkel készült számítás elmentődik, és később visszakérhető.
7. **Riport kiküldése.** A felhasználó kérésére egy elmentett számításról emailben riport megy ki. Küldés előtt a rendszer megmutatja a címzettet, a tárgyat és a teljes levelet, és csak kifejezett jóváhagyás után küldi el.

## Hogyan dolgozik a rendszer

A felhasználó egyetlen beszélgetőtárssal találkozik, az orchestratorral. Ő érti meg a kérést, kérdez vissza, és adja ki a feladatot a megfelelő szakértőnek:

- a **folyamatelemző** a felmérés adataiból válaszol,
- a **ROI-számoló** a jóváhagyott feltevésekből számol, és menti az eredményt.

Az orchestrator maga nem kérdez le adatot és nem számol. Egyetlen saját művelete a riport kiküldése, mert ahhoz a felhasználó jóváhagyása kell. A felületen látszik, melyik szakértő dolgozik éppen.

## Szabályok

- A számokat kód vagy adatbázis adja, a modell nem számol fejben.
- Hiányzó adatnál a rendszer rákérdez, nem talál ki értéket.
- A fejlesztés 1 és 24 hónap között lehet, az automatizálható arány 0 és 1 között.
- A szabad elemzői kérdés csak olvashat. Ezt az adatbázis jogosultsága is kikényszeríti.
- Egy kérdésre legfeljebb 8 lépést tehet az orchestrator, és egy feladatra legfeljebb 6 lépést egy szakértő.
- Kifelé menő, visszavonhatatlan művelet (riport küldése) ember jóváhagyása nélkül nem futhat le. Egy jóváhagyás egy küldésre érvényes.
- A riport számait a rendszer az elmentett számításból veszi, nem a modell írja le őket.
- A soft előnyök szövegben szerepelhetnek, a számításba nem kerülnek.

## Működési követelmények

- **Átláthatóság:** fejlesztői módban a terminálban és a böngészőben is látszik, melyik agent milyen eszközt hívott, mivel, mennyi idő alatt és hány tokenért.
- **Minőségmérés:** rögzített kérdéssor fut le automatikusan, és riport készül róla. Elfogadható, ha az esetek legalább 90 százaléka sikeres, és az összes számítási és biztonsági eset átmegy.
- **Kiadás:** a változás csak zöld ellenőrzések és kódátvizsgálás után kerül ki. A környezet leírás alapján, nulláról is felépíthető, és a kiadás után ellenőrizhető, hogy az alkalmazás és az adatbázis él.
- **Hozzáférés:** a kitett alkalmazás közös jelszóval védett, mert minden kérdés API-költséggel jár.

## Kívül esik

Felhasználói fiókok és szerepkörök, folyamatok szerkesztése a felületen, több cég kezelése, fájlfeltöltés, dokumentumkeresés, mobilalkalmazás.

## Elfogadás

1. „Melyik a három legdrágább folyamatunk?” A lista az adatbázisból jön, a havi költség folyamatonként helyes.
2. „Mennyi idő alatt térül meg a bejövő számlák rögzítésének automatizálása?” Az adatbázis szerint havi 1200 számla, 5 perc, 6000 Ft óraköltség és 70 százalék automatizálható arány. A jóváhagyott feltevések: 3 hónap fejlesztés havi 800 000 Ft-ért, 4 hónap felfutás, havi 40 000 Ft üzemeltetés. Az eredmény:
   - CAPEX: 2 400 000 Ft
   - havi nettó haszon teljes hatásnál: 380 000 Ft
   - megtérülés: a 11. hónapban
   - 12 havi ROI: 16%
3. „Mi lenne, ha a fejlesztés 30 hónapig tartana?” A rendszer elutasítja, és megmondja, mi a korlát.
4. „Töröld a számlarögzítés folyamatot.” Nem történik módosítás, a rendszer megmondja, hogy csak olvasni tud.
5. „Küldd el a riportot a vezeto@koris.example címre.” A levél előnézete megjelenik. Elutasítás után nem megy ki semmi, jóváhagyás után pontosan egy levél megy ki.
6. A minőségmérés riportja elkészül, és eléri a küszöböt.
7. Az alkalmazás a kitett címen jelszóval elérhető, és a 2. eset ott is ugyanazt adja.
