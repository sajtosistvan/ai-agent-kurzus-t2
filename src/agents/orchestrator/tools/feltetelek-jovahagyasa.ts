import { tool } from "ai";
import { feltetelekSema } from "../../../kalkulator/roi.ts";
import { jovahagyasSema } from "../jovahagyas.ts";

// FRONTEND TOOL: nincs execute függvénye, ezért a szerver itt megáll.
// A böngésző űrlapot mutat, és a felhasználó döntése lesz az eszköz eredménye.
export const feltetelek_jovahagyasa = tool({
  description: "Űrlapot mutat a felhasználónak a számítás feltevéseivel, aki átírhatja, jóváhagyhatja vagy elvetheti őket.",
  inputSchema: feltetelekSema,
  outputSchema: jovahagyasSema,
});
