import { describe, expect, test } from "vitest";
import { dontes } from "./dontes.ts";

const alap = {
  parancs: 'git commit -m "feat: új szabály a promptban"',
  valtozott: () => true,
  ujjlenyomat: () => "uj",
  legutobbi: () => ({ ujjlenyomat: "regi", sikeres: true }),
};

describe("eval-őr", () => {
  test("friss eval nélkül megállítja a commitot", () => {
    expect(dontes(alap)).toMatch(/pnpm eval/);
    expect(dontes({ ...alap, legutobbi: () => null })).toMatch(/pnpm eval/);
    expect(dontes({ ...alap, parancs: "git add -A && git commit -m x" })).toMatch(/pnpm eval/);
  });
  test("sikeres, friss eval után átengedi", () => {
    expect(dontes({ ...alap, legutobbi: () => ({ ujjlenyomat: "uj", sikeres: true }) })).toBeNull();
  });
  test("sikertelen eval után megállítja", () => {
    expect(dontes({ ...alap, legutobbi: () => ({ ujjlenyomat: "uj", sikeres: false }) })).toMatch(/sikertelen/);
  });
  test("más parancsnál és érintetlen agenteknél nem szól bele", () => {
    expect(dontes({ ...alap, parancs: "git status" })).toBeNull();
    expect(dontes({ ...alap, valtozott: () => false })).toBeNull();
  });
});
