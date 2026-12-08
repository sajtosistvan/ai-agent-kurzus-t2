// A HARD ROI KALKULÁTOR: sima függvény, nincs benne AI.
//
// Hard ROI: csak azzal számol, ami forintosítható és a mai állapothoz mérhető
// (munkaidő, óraköltség, darabszám, költségek). A soft előnyök (gyorsabb válasz,
// elégedettebb ügyfél, kevesebb monoton munka) valósak, de ide szám nem kerül belőlük.
//
// A bemenet két részből áll:
//   metrika      KAPCSOLÓ: melyik mutatót kérjük. Ezt az agent választja a kérdés alapján.
//   nyolc szám   ezeket a felhasználó adja meg, az agent csak beírja őket.
//
// A számolás három lépés:
//   AS IS   mennyibe kerül a folyamat ma
//   TO BE   mennyibe kerül az agenttel
//   IDŐBEN  hónapról hónapra: előbb a fejlesztés (csak költség), utána a hatás fokozatos felfutása
//
// Determinisztikus: ugyanabból a bemenetből mindig ugyanazt adja.
// Ha egy szám hiányzik vagy értelmetlen, NEM találgat, hanem megmondja, mi a baj.

// A kapcsoló három állása.
export const METRIKAK = {
  megterules_ido: "A projekt indulásától hány hónap alatt térül meg az egyszeri költség (break-even)",
  roi_12_havi: "A projekt indulásától számított első 12 hónap megtérülése százalékban",
  netto_haszon: "Havi nettó haszon forintban, teljes hatásnál",
} as const;

export type Metrika = keyof typeof METRIKAK;

export type RoiBemenet = {
  metrika: Metrika; // a kapcsoló: az agent választja
  ora_koltseg_ft: number | null; // a munkatárs teljes óraköltsége
  perc_per_tranzakcio: number | null; // ennyi idő megy el egy tranzakcióra
  tranzakcio_per_ho: number | null; // havi darabszám
  atvett_arany: number | null; // a munka mekkora részét veszi át az agent, 0 és 1 között
  ai_koltseg_per_ho_ft: number | null; // az üzemeltetés havi költsége (OPEX)
  egyszeri_koltseg_ft: number | null; // a bevezetés egyszeri költsége (CAPEX)
  fejlesztes_honap: number | null; // ennyi hónapig tart a fejlesztés: addig nincs se haszon, se OPEX
  felfutas_honap: number | null; // az éles indulás után ennyi hónap alatt éri el a teljes hatást
};

export type RoiEredmeny =
  | {
      ok: true;
      metrika: Metrika;
      ertek: number | null; // a kért mutató értéke; null, ha a bevezetés soha nem térül meg
      egyseg: string;
      levezetes: string[]; // a számítás lépései, ember által olvashatóan
    }
  | { ok: false; hiba: string; hianyzik: string[] };

const SZAMOK = [
  "ora_koltseg_ft",
  "perc_per_tranzakcio",
  "tranzakcio_per_ho",
  "atvett_arany",
  "ai_koltseg_per_ho_ft",
  "egyszeri_koltseg_ft",
  "fejlesztes_honap",
  "felfutas_honap",
] as const;

const ft = (n: number) => Math.round(n).toLocaleString("hu-HU") + " Ft";

export function roiSzamol(be: RoiBemenet): RoiEredmeny {
  // 1. ELLENŐRZÉS: létező metrikát kértek?
  if (!(be.metrika in METRIKAK)) {
    return { ok: false, hiba: "Ismeretlen metrika. Választható: " + Object.keys(METRIKAK).join(", "), hianyzik: [] };
  }

  // 2. ELLENŐRZÉS: megvan mind a nyolc szám?
  const hianyzik = SZAMOK.filter((m) => typeof be[m] !== "number" || !Number.isFinite(be[m]));
  if (hianyzik.length > 0) {
    return { ok: false, hiba: "Hiányzó adat: " + hianyzik.join(", "), hianyzik: [...hianyzik] };
  }

  // Innentől biztosan szám mind a nyolc.
  const oraKoltseg = be.ora_koltseg_ft as number;
  const perc = be.perc_per_tranzakcio as number;
  const darab = be.tranzakcio_per_ho as number;
  const arany = be.atvett_arany as number;
  const opex = be.ai_koltseg_per_ho_ft as number;
  const capex = be.egyszeri_koltseg_ft as number;
  const fejlesztes = be.fejlesztes_honap as number;
  const felfutas = be.felfutas_honap as number;

  // 3. ELLENŐRZÉS: értelmesek a számok?
  if (arany <= 0 || arany > 1) {
    return { ok: false, hiba: "Az atvett_arany 0 és 1 közötti szám legyen (70 százalék = 0.7).", hianyzik: [] };
  }
  if (oraKoltseg <= 0 || perc <= 0 || darab <= 0 || capex <= 0 || opex < 0) {
    return { ok: false, hiba: "A költségek, az idő és a darabszám pozitív számok legyenek.", hianyzik: [] };
  }
  if (fejlesztes < 0 || felfutas < 0) {
    return { ok: false, hiba: "A fejlesztes_honap és a felfutas_honap nem lehet negatív.", hianyzik: [] };
  }

  // 4. AS IS: mennyibe kerül a folyamat ma
  const maiOra = (darab * perc) / 60;
  const maiKoltseg = maiOra * oraKoltseg;

  // 5. TO BE: mennyibe kerül az agenttel, teljes hatásnál
  const megtakaritas = maiKoltseg * arany; // ennyi emberi munkát vesz át az agent
  const maradoMunka = maiKoltseg - megtakaritas;
  const ujKoltseg = maradoMunka + opex;
  const nettoHaszon = maiKoltseg - ujKoltseg;

  const levezetes = [
    `AS IS: ${darab} db × ${perc} perc = ${Math.round(maiOra * 10) / 10} óra/hó, × ${ft(oraKoltseg)} = ${ft(maiKoltseg)}/hó`,
    `TO BE: az emberi munka ${Math.round((1 - arany) * 100)}%-a marad = ${ft(maradoMunka)}/hó, + ${ft(opex)} OPEX = ${ft(ujKoltseg)}/hó`,
    `Havi nettó haszon teljes hatásnál: ${ft(maiKoltseg)} − ${ft(ujKoltseg)} = ${ft(nettoHaszon)}/hó`,
  ];

  // 6. IDŐBEN: egy adott hónap eredménye a projekt indulásától számolva
  function haviEredmeny(honap: number): number {
    if (honap <= fejlesztes) return 0; // fejlesztés: még nincs haszon és nincs OPEX
    const uzemHonap = honap - fejlesztes; // hányadik hónapja fut élesben
    const hatas = felfutas > 0 ? Math.min(1, uzemHonap / felfutas) : 1; // 4 hónapos felfutás: 25, 50, 75, 100%
    return megtakaritas * hatas - opex;
  }

  // 7. A KAPCSOLÓ: a kért metrika dönti el, mi az utolsó lépés
  switch (be.metrika) {
    case "netto_haszon":
      return { ok: true, metrika: be.metrika, ertek: Math.round(nettoHaszon), egyseg: "Ft/hó", levezetes };

    case "megterules_ido": {
      levezetes.push(`Időben: ${fejlesztes} hónap fejlesztés (${ft(capex)} CAPEX), utána ${felfutas} hónap alatt fut fel a hatás`);

      // Hónapról hónapra visszük a halmozott eredményt, amíg el nem éri a nullát. Ez a break-even.
      let honap: number | null = null;
      let halmozott = -capex;
      for (let h = 1; h <= 120 && nettoHaszon > 0; h++) {
        const ebbenAHonapban = haviEredmeny(h);
        if (halmozott + ebbenAHonapban >= 0) {
          // A hónapon belül arányosan: mennyi hiányzott még, és mennyit hozott ez a hónap.
          honap = Math.round((h - 1 + -halmozott / ebbenAHonapban) * 10) / 10;
          break;
        }
        halmozott += ebbenAHonapban;
      }

      levezetes.push(
        honap === null
          ? "Megtérülés: nincs, az AI többe kerül, mint amit megtakarít"
          : `Megtérülés (break-even): a projekt indulásától ${honap} hónap`,
      );
      return { ok: true, metrika: be.metrika, ertek: honap, egyseg: "hónap a projekt indulásától", levezetes };
    }

    case "roi_12_havi": {
      let elsoEv = 0;
      for (let h = 1; h <= 12; h++) elsoEv += haviEredmeny(h);
      const szazalek = Math.round(((elsoEv - capex) * 100) / capex);
      levezetes.push(`Időben: ${fejlesztes} hónap fejlesztés, utána ${felfutas} hónap alatt fut fel a hatás`);
      levezetes.push(`12 havi ROI: (${ft(elsoEv)} − ${ft(capex)}) / ${ft(capex)} = ${szazalek}%`);
      return { ok: true, metrika: be.metrika, ertek: szazalek, egyseg: "%", levezetes };
    }
  }
}
