import { test } from "node:test";
import assert from "node:assert/strict";
import { ADR_NEM_KELL, commitParancs, hookDontes, vanAdrFajl } from "./claude-hook.ts";

const nagyDiff: string = Array.from({ length: 9 }, (_, i) => `5\t0\tf${i}.ts`).join("\n");
const kisDiff: string = "3\t1\ta.ts";

test("a git commit parancsot felismeri, mást nem", () => {
  assert.equal(commitParancs("git commit -m 'x'"), true);
  assert.equal(commitParancs("git add . && git commit -F msg.txt"), true);
  assert.equal(commitParancs("git -C repo commit -m x"), true);
  assert.equal(commitParancs("git status"), false);
  assert.equal(commitParancs("git log --grep commit"), false);
  assert.equal(commitParancs("pnpm test"), false);
});

test("az ADR-fájlt a docs/adr mappában ismeri fel, a gyökérben és a fazis-4 alatt is", () => {
  assert.equal(vanAdrFajl("10\t0\tdocs/adr/0003-x.md"), true);
  assert.equal(vanAdrFajl("10\t0\tfazis-4-agent-loop/docs/adr/INDEX.md"), true);
  assert.equal(vanAdrFajl("10\t0\tdocs/readme.md"), false);
});

test("nem commit parancsra és kis diffre nincs beavatkozás", () => {
  assert.equal(hookDontes({ parancs: "git status", numstat: nagyDiff }), null);
  assert.equal(hookDontes({ parancs: "git commit -m x", numstat: kisDiff }), null);
});

test("nagy diff ADR nélkül: a commit megáll, és Claude megkapja, mit tegyen", () => {
  const dontes = hookDontes({ parancs: "git commit -m x", numstat: nagyDiff });
  assert.equal(dontes?.permissionDecision, "deny");
  assert.match(dontes?.permissionDecisionReason ?? "", /ADR/);
  assert.match(dontes?.permissionDecisionReason ?? "", /adr-iro/);
  assert.match(dontes?.permissionDecisionReason ?? "", new RegExp(ADR_NEM_KELL));
});

test("ha az ADR már a commitban van, vagy Claude jelzi, hogy nem kell, a commit mehet", () => {
  assert.equal(hookDontes({ parancs: "git commit -m x", numstat: nagyDiff + "\n20\t0\tdocs/adr/0003-x.md" }), null);
  assert.equal(hookDontes({ parancs: `${ADR_NEM_KELL}=1 git commit -m x`, numstat: nagyDiff }), null);
});
