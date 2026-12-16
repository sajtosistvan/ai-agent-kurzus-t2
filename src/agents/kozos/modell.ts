import { anthropic } from "@ai-sdk/anthropic";

export const MODELL = process.env.MODELL || "claude-haiku-5-5";
export const modell = anthropic(MODELL);
