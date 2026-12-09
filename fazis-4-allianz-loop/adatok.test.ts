import { test } from "node:test";
import assert from "node:assert/strict";
import { hivasKoltsegFt } from "./adatok.ts";

test("1 millió bemeneti token a demó árfolyamon 330 Ft", () => {
  assert.equal(hivasKoltsegFt(1_000_000, 0), 330);
});

test("1 millió kimeneti token a demó árlistán ötször annyi", () => {
  assert.equal(hivasKoltsegFt(0, 1_000_000), 1650);
});

test("nulla token nulla forint", () => {
  assert.equal(hivasKoltsegFt(0, 0), 0);
});
