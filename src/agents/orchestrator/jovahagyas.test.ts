import type { ModelMessage } from "ai";
import { describe, expect, test } from "vitest";
import { jovahagyottFeltetelek } from "./jovahagyas.ts";

const feltetelek = {
  folyamat: "Bérszámfejtés",
  havi_darab: 350,
  perc: 15,
  ora_koltseg_ft: 6600,
  automatizalhato_arany: 0.45,
  fejlesztes_honap: 3,
  fejlesztes_havi_ft: 800_000,
  felfutas_honap: 4,
  uzemeltetes_havi_ft: 40_000,
};

const urlap = (jovahagyva: boolean, modositas = {}): ModelMessage => ({
  role: "tool",
  content: [
    {
      type: "tool-result",
      toolCallId: "1",
      toolName: "feltetelek_jovahagyasa",
      output: { type: "json", value: { jovahagyva, feltetelek: { ...feltetelek, ...modositas } } },
    },
  ],
});
const szamitas: ModelMessage = {
  role: "tool",
  content: [{ type: "tool-result", toolCallId: "2", toolName: "roi_szamolo", output: { type: "text", value: "kész" } }],
};

describe("jovahagyottFeltetelek", () => {
  test("jóváhagyás nélkül nincs számítás", () => {
    expect(jovahagyottFeltetelek([])).toBeNull();
    expect(jovahagyottFeltetelek([urlap(false)])).toBeNull();
  });
  test("a jóváhagyott értékeket adja vissza", () => {
    expect(jovahagyottFeltetelek([urlap(true)])).toEqual(feltetelek);
  });
  test("egy jóváhagyás egy számításra érvényes", () => {
    expect(jovahagyottFeltetelek([urlap(true), szamitas])).toBeNull();
    expect(jovahagyottFeltetelek([urlap(true), szamitas, urlap(true, { perc: 12 })])?.perc).toBe(12);
  });
  test("a böngészőből érkező hibás értéket nem fogadja el", () => {
    expect(jovahagyottFeltetelek([urlap(true, { fejlesztes_honap: 30 })])).toBeNull();
  });
});
