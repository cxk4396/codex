import path from "node:path";
import dotenv from "dotenv";
import type { AppEnv } from "../types/env";

dotenv.config();

export const appEnv: AppEnv = {
  aiApiBaseUrl: process.env.AI_API_BASE_URL ?? "https://api.timebackward.com/v1",
  aiApiKey: process.env.AI_API_KEY ?? "",
  aiApiModel: process.env.AI_API_MODEL ?? "gpt-5.4-mini",
  geminiApiBaseUrl: process.env.GEMINI_API_BASE_URL ?? "https://api.timebackward.com",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-3.1-flash-image-preview",
  browserUrl: process.env.MATERIAL_BROWSER_URL ?? "https://www.google.com",
  appDataDir: path.resolve(process.cwd(), process.env.APP_DATA_DIR ?? "./app-data"),
  mockAi: (process.env.MOCK_AI ?? "true").toLowerCase() === "true",
  wsPort: Number(process.env.WS_PORT ?? "38991")
};
