/**
 * Settings shared by playwright.config.ts (the server it starts) and the tests. Everything here is
 * for the local/CI test server only: the LMS secret is a throwaway test value.
 */
export const E2E_PORT = Number(process.env.E2E_PORT ?? 3100);
export const PLATFORM = `localhost:${E2E_PORT}`;
export const E2E_LMS_SECRET = "e2e-only-lms-secret-never-used-in-production";
export const E2E_CRON_SECRET = "e2e-only-cron-secret-0001";
/** Every site and account the tests create uses these, and global teardown deletes them. */
export const E2E_SLUG_PREFIX = "e2e-";
export const E2E_EMAIL_DOMAIN = "example.test";

export const origins = {
  marketing: `http://${PLATFORM}`,
  app: `http://app.${PLATFORM}`,
  site: (slug: string) => `http://${slug}.${PLATFORM}`,
  /** Custom domains in tests end in .test; Chromium maps them to 127.0.0.1 (playwright.config.ts). */
  custom: (domain: string) => `http://${domain}:${E2E_PORT}`,
};
