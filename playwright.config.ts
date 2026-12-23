import { defineConfig, devices } from "@playwright/test";

const APP = "http://localhost:3100";
const SUPABASE = "http://localhost:54399";

/** Uses the Chrome already installed on this computer. Set PW_CHANNEL=msedge for Edge. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: APP, channel: process.env.PW_CHANNEL ?? "chrome", trace: "retain-on-failure" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL ?? "chrome" } }],
  webServer: [
    { command: "node tests/support/supabase-emulator.ts", url: SUPABASE, reuseExistingServer: !process.env.CI },
    {
      command: "npx next build && npx next start -p 3100", url: APP, timeout: 120_000, reuseExistingServer: !process.env.CI,
      env: { NEXT_DIST_DIR: ".next-e2e", NEXT_PUBLIC_SUPABASE_URL: SUPABASE, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-key", NEXT_PUBLIC_SITE_URL: APP },
    },
  ],
});
