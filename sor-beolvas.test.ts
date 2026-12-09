import { test } from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { kilepes, sorBeolvas } from "./sor-beolvas.ts";

test("a vége, az exit és az üres sor kilépés", () => {
  assert.equal(kilepes(""), true);
  assert.equal(kilepes("  vége "), true);
  assert.equal(kilepes("EXIT"), true);
  assert.equal(kilepes("Megéri?"), false);
});

test("a cső sorai megmaradnak, amíg a modell válaszolna, a vége null", async () => {
  const bemenet = new PassThrough();
  const kimenet = new PassThrough();
  const be = sorBeolvas(bemenet, kimenet, "TE: ");

  bemenet.write("elso kerdes\n");
  const elso = await be.kovetkezo();
  bemenet.write("masodik kerdes\nexit\n");
  bemenet.end();

  const masodik = await be.kovetkezo();
  const harmadik = await be.kovetkezo();
  const vege = await be.kovetkezo();

  assert.equal(elso, "elso kerdes");
  assert.equal(masodik, "masodik kerdes");
  assert.equal(harmadik, "exit");
  assert.equal(vege, null);
  be.zar();
});
