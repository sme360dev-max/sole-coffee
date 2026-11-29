import base from "./playwright.config";
import { defineConfig } from "@playwright/test";
export default defineConfig({ ...base, webServer: undefined, workers: 4, use: { ...base.use, baseURL: process.env.LIVE_URL } });
