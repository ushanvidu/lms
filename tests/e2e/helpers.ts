import { randomBytes } from "node:crypto";
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { signLmsRequest } from "@/lib/lms/signature";
import { E2E_EMAIL_DOMAIN, E2E_LMS_SECRET, E2E_SLUG_PREFIX, origins } from "./env";
import { sql } from "./db";

export const runId = () => randomBytes(4).toString("hex");

export type Provisioned = { siteId: string; slug: string; plan: string; dashboardUrl: string; siteUrl: string; loginUrl: string; created: boolean };

/** POST /api/provision exactly as the LMS would, signed with the test secret. */
export async function provisionRequest(request: APIRequestContext, payload: Record<string, unknown>, opts: { secret?: string; nonce?: string } = {}) {
  const body = JSON.stringify(payload);
  const nonce = opts.nonce ?? `e2e${randomBytes(12).toString("hex")}`;
  const headers = { "content-type": "application/json", ...signLmsRequest(body, opts.secret ?? E2E_LMS_SECRET, Math.floor(Date.now() / 1000), nonce) };
  return { response: await request.post(`${origins.marketing}/api/provision`, { data: body, headers }), nonce, body, headers };
}

/** A fresh fictional teacher with a draft Pro site. */
export async function provisionTeacher(request: APIRequestContext, overrides: Record<string, unknown> = {}): Promise<Provisioned> {
  const id = runId();
  const { response } = await provisionRequest(request, {
    externalId: `e2e-${id}`,
    name: `Test Teacher ${id}`,
    email: `${E2E_SLUG_PREFIX}${id}@${E2E_EMAIL_DOMAIN}`,
    phone: "0771234567",
    plan: "PRO",
    slug: `${E2E_SLUG_PREFIX}${id}`,
    ...overrides,
  });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()) as Provisioned;
}

/** Opens the one-time sign-in link and waits for the site's dashboard. */
export async function signIn(page: Page, teacher: Provisioned) {
  await page.goto(teacher.loginUrl);
  await page.waitForURL(`**/sites/${teacher.siteId}**`);
}

/** Presses Publish in the dashboard header and waits for the confirmation. */
export async function publish(page: Page, siteId: string) {
  if (!page.url().includes(`/sites/${siteId}`)) await page.goto(`${origins.app}/sites/${siteId}`);
  await page.getByRole("button", { name: /^Publish( site)?$/ }).first().click();
  await expect(page.getByText(/Your site is live!|Published \(version \d+\)/).first()).toBeVisible({ timeout: 20_000 });
}

/** Content edits for tests go straight to the draft rows; Publish then freezes them. */
export async function setHeadline(siteId: string, text: string) {
  await sql(`UPDATE "TeacherProfile" SET headline = $2 WHERE "siteId" = $1`, [siteId, JSON.stringify({ en: text, si: `සිං ${text}` })]);
}
