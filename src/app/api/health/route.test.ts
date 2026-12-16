import { afterEach, expect, test, vi } from "vitest";
import { GET } from "./route.ts";

afterEach(() => vi.unstubAllEnvs());

// A környezet neve adatbázishiba esetén is látszik, ezért a teszt adatbázis nélkül is érvényes.
test("a health válasz megnevezi a Railway-környezetet", async () => {
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", "uat");
  expect(await (await GET()).json()).toMatchObject({ kornyezet: "uat" });
});

test("Railwayen kívül a környezet neve helyi", async () => {
  vi.stubEnv("RAILWAY_ENVIRONMENT_NAME", undefined);
  expect(await (await GET()).json()).toMatchObject({ kornyezet: "helyi" });
});
