import type { NextConfig } from "next";

const config: NextConfig = {
  // A típusellenőrzés külön lépés: pnpm typecheck, a CI-ban is.
  typescript: { ignoreBuildErrors: true },
};

export default config;
