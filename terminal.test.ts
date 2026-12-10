import { test } from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { kilepes, sorOlvaso } from "./terminal.ts";

test("a vége, az exit és az üres sor kilépés", () => {
  assert.equal(kilepes(""), true);
  assert.equal(kilepes("  vége "), true);
  assert.equal(kilepes("vege"), true);
  assert.equal(kilepes("EXIT"), true);
  assert.equal(kilepes("Megéri?"), false);
});

test("a cső sorai megmaradnak, amíg a modell válaszol, a bemenet vége üres sor", async () => {
  const bemenet = new PassThrough();
  const kimenet = new PassThrough();
  const olvaso = sorOlvaso(bemenet, kimenet);

  bemenet.write("elso kerdes\n");
  const elso: string = await olvaso.beker("TE: ");
  // Amíg a modell válaszolna, két sor is jön, és véget ér a bemenet.
  bemenet.write("masodik kerdes\nexit\n");
  bemenet.end();

  assert.equal(elso, "elso kerdes");
  assert.equal(await olvaso.beker("TE: "), "masodik kerdes");
  assert.equal(await olvaso.beker("TE: "), "exit");
  assert.equal(await olvaso.beker("TE: "), "");
  assert.equal(await olvaso.beker("TE: "), "");
  olvaso.zar();
});
