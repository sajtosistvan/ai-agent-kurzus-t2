// CLAUDE CODE HOOK: ugyanaz a szabály, mint a git pre-commit hooknál, de Claude-nak szól.
//
// PreToolUse hook a Bash eszközre: minden Bash-parancs előtt lefut, a parancsot JSON-ban kapja a stdin-en.
// Ha a parancs git commit, és a staged diff nagy, de nincs benne ADR-fájl, a commitot egyszer megállítja.
// Az indoklást Claude kapja meg: megnézi, született-e döntés, és ha igen, az ADR még ugyanabba a commitba kerül.
// Ha nem kell ADR, Claude az ADR_NEM_KELL=1 előtaggal újra commitol, és a hook átengedi.
//
// A git hook (pre-commit) a te kézi commitjaidra figyel, ez a Claude commitjaira. A méretet ugyanaz a függvény méri.
// Bekötés: a repo gyökerének .claude/settings.json fájlja, "hooks" > "PreToolUse".

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { NAGY_DIFF_FAJL, NAGY_DIFF_SOR, diffMeret, numstatBont, type DiffMeret } from "./adr-figyelmeztetes.ts";

export const ADR_NEM_KELL: string = "ADR_NEM_KELL";

export type HookDontes = { permissionDecision: "deny"; permissionDecisionReason: string };

export function commitParancs(parancs: string): boolean {
  return /\bgit\s+(?:-C\s+\S+\s+)?commit\b/.test(parancs);
}

export function vanAdrFajl(numstat: string): boolean {
  return numstatBont(numstat).some((sor) => /(^|\/)docs\/adr\//.test(sor.fajl));
}

// Tiszta függvény: a parancsból és a diffből dönt. A git hívása és a JSON a main()-ben van.
export function hookDontes(be: { parancs: string; numstat: string }): HookDontes | null {
  if (!commitParancs(be.parancs)) return null;
  if (be.parancs.includes(`${ADR_NEM_KELL}=1`)) return null;
  if (vanAdrFajl(be.numstat)) return null;
  const meret: DiffMeret = diffMeret(numstatBont(be.numstat));
  if (meret.sor < NAGY_DIFF_SOR && meret.fajl < NAGY_DIFF_FAJL) return null;
  return {
    permissionDecision: "deny",
    permissionDecisionReason:
      `ADR-figyelő hook: a commit nagy (${meret.sor} sor, ${meret.fajl} fájl), és nincs benne ADR. ` +
      "Nézd meg, született-e architekturális döntés ebben a változásban. " +
      "Ha igen, az ADR-skill szerint rögzíttesd az adr-iro subagenttel, add hozzá a commithoz (git add), és commitolj újra. " +
      `Ha nem kell ADR, egy mondatban mondd meg a felhasználónak, miért, és ugyanazt a commitot ${ADR_NEM_KELL}=1 előtaggal futtasd újra.`,
  };
}

// A commit ugyanabban a parancsban is stage-elhet (git add ... && git commit, vagy commit -a).
// Ilyenkor a még nem staged változás is a commitba megy, ezért a HEAD-hez mérünk.
function numstatParancshoz(parancs: string): string {
  const mindenValtozas: boolean = /\bgit\s+add\b/.test(parancs) || /\bcommit\b[^&|;]*\s-(a|-all)\b/.test(parancs);
  if (!mindenValtozas) return execFileSync("git", ["diff", "--cached", "--numstat"], { encoding: "utf8" });
  // A git add új fájlokat is felvehet, ezeket a git diff HEAD nem látja: soronként hozzáadjuk őket.
  const kovetett: string = execFileSync("git", ["diff", "HEAD", "--numstat"], { encoding: "utf8" });
  const ujFajlok: string[] = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { encoding: "utf8" })
    .split("\n")
    .filter((fajl) => fajl !== "");
  const ujSorok: string[] = ujFajlok.map((fajl) => {
    let sorok: number = 0;
    try {
      const tartalom: string = readFileSync(fajl, "utf8");
      sorok = tartalom === "" ? 0 : tartalom.replace(/\n$/, "").split("\n").length;
    } catch {
      // olvashatatlan fájl: fájlként számít, sor nélkül
    }
    return `${sorok}\t0\t${fajl}`;
  });
  return [kovetett.trimEnd(), ...ujSorok].filter((sor) => sor !== "").join("\n");
}

export function main(): number {
  try {
    const bemenet = JSON.parse(readFileSync(0, "utf8")) as { tool_input?: { command?: unknown } };
    const parancs: string = typeof bemenet.tool_input?.command === "string" ? bemenet.tool_input.command : "";
    if (!commitParancs(parancs)) return 0;
    const dontes: HookDontes | null = hookDontes({ parancs, numstat: numstatParancshoz(parancs) });
    if (dontes) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", ...dontes } }));
  } catch {
    // A hook hibája sosem állíthatja meg a munkát: ilyenkor a commit a szokásos módon megy.
  }
  return 0;
}

const inditott: string | undefined = process.argv[1];
if (inditott && import.meta.url === pathToFileURL(inditott).href) {
  process.exit(main());
}
