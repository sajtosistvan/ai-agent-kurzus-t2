# ADR-0002: A Claude által indított nagy commit ADR nélkül megáll

- Státusz: elfogadott
- Dátum: 2026-12-10
- Döntéshozók: Sajtos István

## Kontextus

A `fazis-4-agent-loop/hookok/pre-commit` git hook nagy staged változásnál (legalább 80 sor vagy legalább 8 fájl) csak egy WARNING sort ír a terminálba. Ezt az ember látja, Claude nem, ezért az ADR csak akkor készült el, ha valaki szólt. A cél az volt, hogy a figyelmeztetés eljusson Claude-hoz, Claude maga indítsa el az ADR-skillt és az `adr-iro` subagentet, és az ADR ugyanabba a commitba kerüljön.

## Döntés

A repó gyökerének `.claude/settings.json` fájljában egy `PreToolUse` hook figyeli a Bash eszközt, és minden parancs előtt lefuttatja a `fazis-4-agent-loop/hookok/claude-hook.ts` fájlt. Ha a parancs `git commit`, a változás nagy (ugyanaz a 80 sor / 8 fájl küszöb, ugyanazzal az `adr-figyelmeztetes.ts` függvénnyel mérve), és nincs benne `docs/adr/` alatti fájl, a hook `permissionDecision: "deny"` válasszal megállítja a commitot. Az indoklást Claude kapja meg: ADR-t írat, hozzáadja a commithoz és újra commitol. Ha nem kell ADR, megmondja a felhasználónak, miért, és `ADR_NEM_KELL=1` előtaggal commitol újra. A git pre-commit hook megmarad a kézi commitokra.

## Következmények

Könnyebb: a nagy változás ADR-je ugyanabba a commitba kerül, és nem múlik azon, hogy valaki szól-e. A szabály egy helyen él, a git hook és a Claude hook ugyanazt a mérést használja.

Nehezebb: minden nagy Claude-commit egyszer megáll, ez egy plusz kör. A hook csak a Claude által indított commitot látja, a kézi commitot nem. Ha a `git add` és a `git commit` egy parancsban van, a hook a HEAD-hez képesti teljes változást méri, a nem követett fájlokkal együtt, ez becslés. A hook hibája sosem állítja meg a munkát: hibánál a commit a szokásos módon megy.

## Elvetett alternatívák

Csak figyelmeztető üzenet (`additionalContext`) a commit megállítása nélkül: elvetve, mert ekkor a commit lefut, mielőtt Claude a figyelmeztetést látná, így az ADR már csak egy következő commitba kerülhetne.
