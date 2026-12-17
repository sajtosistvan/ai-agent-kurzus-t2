# ROI-agent a Vercel AI SDK-val: üzleti követelmények

Üzleti követelményspecifikáció (BRS, business requirements specification). Azt írja le, mit kér az üzlet, a megvalósítás módját az `architektura.md` adja.

## Cél

Egy üzleti felhasználó a terminálban beszélgetve kiszámolja, megtérül-e egy AI agent bevezetése egy ismétlődő folyamatra.

Ugyanazt tudja, mint a kézzel írt szintek (3., 4. és 6. szint) együtt, de keretrendszerrel megírva, hogy a kettő összevethető legyen.

## Felhasználó

Folyamatgazda vagy vezető, aki ismeri a saját folyamatának számait (darabszám, idő, óraköltség), de nem programozó.

## Funkciók

1. A felhasználó szabad szöveggel leírja a folyamatot.
2. Ha egy szám hiányzik a számoláshoz, az agent egy mondatban rákérdez, és nem találja ki.
3. Az agent kiszámolja a bevezetés egyszeri költségét (CAPEX) a fejlesztés hónapjaiból.
4. Az agent kiszámolja a megtérülést a kért mutatóval: megtérülési idő, 12 havi ROI vagy havi nettó haszon. Ha a felhasználó nem kér mást, a megtérülési idő az alapértelmezés.
5. A válasz streamelve jelenik meg a terminálban.
6. Látszik, melyik eszközt hívta az agent, milyen bemenettel, és mit kapott vissza.
7. A beszélgetés több körös: a felhasználó újabb kérdést tehet fel, az agent emlékszik az előzményre. Üres sorra vagy a `vége` szóra kilép.

## Szabályok

- A modell fejben nem számol. Minden számot eszköz ad, vagy a felhasználó mondott.
- A fejlesztés legfeljebb 24 hónap lehet.
- Az átvett arány 0 és 1 közötti szám.
- A szabályokat a kód kényszeríti ki, a prompt csak kéri.
- Az agent legfeljebb 8 lépést tehet egy kérdésre.

## Kívül esik

Webes felület, bejelentkezés, adatbázis, mentett beszélgetés, deploy, tesztek, subagent, napló fájlba.

## Elfogadás

Az órai mintakérdésre (havi 1200 számla, 5 perc, 6000 Ft óraköltség, 70 százalék átvett arány, havi 40 000 Ft AI-költség, 3 hónap fejlesztés, 4 hónap felfutás) ez jön ki:

- CAPEX: 2 400 000 Ft
- megtérülés: a 11. hónapban
- kérésre a 12 havi ROI: 16%
