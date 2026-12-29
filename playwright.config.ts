import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 180000,
  expect: { timeout: 30000 },
  use: {
    baseURL: "http://127.0.0.1:3000",
    channel: process.platform === "win32" ? "chrome" : undefined,
    extraHTTPHeaders: { "x-test-run": crypto.randomUUID() },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: true,
    timeout: 160000,
  },
});
