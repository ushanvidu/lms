import { defineConfig, devices } from "@playwright/test";
import { E2E_CRON_SECRET, E2E_LMS_SECRET, E2E_PORT, PLATFORM, origins } from "./tests/e2e/env";

/**
 * End-to-end tests (phase 8) against a production build: `npm run test:e2e` builds with
 * PLATFORM_DOMAIN=localhost:3100 and runs `next start` on that port (3000 is often busy locally).
 * Needs the database up and seeded (npm run db:up && npm run db:seed). Test data uses the slug
 * prefix "e2e-" and is deleted by global teardown.
 */
export default defineConfig({
  testDir: "tests/e2e",
  // One database and one server: run the files one after another.
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  use: {
    baseURL: origins.marketing,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    // *.localhost resolves to 127.0.0.1 in Chromium already; custom domains in tests end in .test.
    launchOptions: { args: ["--host-resolver-rules=MAP *.test 127.0.0.1"] },
  },
  projects: [{ name: "chromium" }],
  webServer: {
    command: `npx next start -p ${E2E_PORT}`,
    url: `${origins.marketing}/robots.txt`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      PLATFORM_DOMAIN: PLATFORM,
      LMS_HMAC_SECRET: E2E_LMS_SECRET,
      CRON_SECRET: E2E_CRON_SECRET,
      // Turnstile stays off in tests (no keys): the forms rely on honeypot + rate limits here.
      TURNSTILE_SITE_KEY: "",
      TURNSTILE_SECRET_KEY: "",
    },
  },
});
