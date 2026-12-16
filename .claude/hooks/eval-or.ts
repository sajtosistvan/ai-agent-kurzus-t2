// Claude Code hook, minden Bash hívás előtt fut.
// Ha az agentek viselkedése változott (prompt, eszköz, kalkulátor), de azóta nem volt sikeres eval,
// megállítja a commitot, és megmondja Claude-nak, mit tegyen.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FIGYELT, ujjlenyomat } from "../../evals/ujjlenyomat.ts";
import { dontes } from "./dontes.ts";

const { tool_input } = JSON.parse(readFileSync(0, "utf8")) as { tool_input?: { command?: string } };
const gyoker = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

const uzenet = dontes({
  parancs: tool_input?.command ?? "",
  valtozott: () => execFileSync("git", ["status", "--porcelain", "--", ...FIGYELT], { cwd: gyoker, encoding: "utf8" }).trim() !== "",
  ujjlenyomat: () => ujjlenyomat(gyoker),
  legutobbi: () => {
    try {
      return JSON.parse(readFileSync(join(gyoker, "evals/riport/legutobbi.json"), "utf8"));
    } catch {
      return null;
    }
  },
});

if (uzenet) {
  console.error(uzenet); // a 2-es kilépési kód megállítja a parancsot, ezt az üzenetet pedig Claude kapja meg
  process.exit(2);
}
