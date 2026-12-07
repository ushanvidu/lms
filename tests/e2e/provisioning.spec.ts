import { expect, test } from "@playwright/test";
import { E2E_EMAIL_DOMAIN, E2E_SLUG_PREFIX, origins } from "./env";
import { provisionRequest, runId, type Provisioned } from "./helpers";
import { sql } from "./db";

/** POST /api/provision as the LMS calls it (D48–D50). */

test("creates a teacher once, then only updates the plan", async ({ request }) => {
  const id = runId();
  const payload = { externalId: `e2e-${id}`, name: "Provision Test Teacher", email: `${E2E_SLUG_PREFIX}${id}@${E2E_EMAIL_DOMAIN}`, phone: "0771234567", plan: "BASIC", slug: `${E2E_SLUG_PREFIX}${id}` };

  const first = await provisionRequest(request, payload);
  expect(first.response.status()).toBe(201);
  const created = (await first.response.json()) as Provisioned;
  expect(created).toMatchObject({ slug: `${E2E_SLUG_PREFIX}${id}`, plan: "BASIC", created: true });
  expect(created.loginUrl).toMatch(new RegExp(`^${origins.app}/welcome#t=`));
  expect(created.dashboardUrl).toBe(`${origins.app}/sites/${created.siteId}`);

  const rows = await sql<{ status: string; plan: string; role: string; whatsapp: string }>(
    `SELECT s.status, s.plan, m.role, st.whatsapp FROM "Site" s JOIN "Membership" m ON m."siteId" = s.id JOIN "SiteSettings" st ON st."siteId" = s.id WHERE s.id = $1`,
    [created.siteId],
  );
  expect(rows).toEqual([{ status: "DRAFT", plan: "BASIC", role: "OWNER", whatsapp: "+94771234567" }]);

  // The same request again is a replay: refused.
  const replay = await request.post(`${origins.marketing}/api/provision`, { data: first.body, headers: first.headers });
  expect(replay.status()).toBe(409);

  // A new, signed call for the same teacher: no second site, the plan changes.
  const again = await provisionRequest(request, { ...payload, plan: "PRO" });
  expect(again.response.status()).toBe(200);
  expect(await again.response.json()).toMatchObject({ siteId: created.siteId, plan: "PRO", created: false });
});

test("refuses bad signatures, invalid payloads and someone else's email", async ({ request }) => {
  const id = runId();
  const payload = { externalId: `e2e-${id}`, name: "Second Test Teacher", email: `${E2E_SLUG_PREFIX}${id}@${E2E_EMAIL_DOMAIN}`, plan: "PRO" };

  const forged = await provisionRequest(request, payload, { secret: "not-the-shared-secret-at-all-000000" });
  expect(forged.response.status()).toBe(401);

  const invalid = await provisionRequest(request, { ...payload, email: "not-an-email", plan: "GOLD" });
  expect(invalid.response.status()).toBe(422);
  const fields = ((await invalid.response.json()) as { fields: { path: string }[] }).fields.map((f) => f.path);
  expect(fields).toEqual(expect.arrayContaining(["email", "plan"]));

  expect((await provisionRequest(request, payload)).response.status()).toBe(201);
  const conflict = await provisionRequest(request, { ...payload, externalId: `e2e-other-${id}` });
  expect(conflict.response.status()).toBe(409);
});

test("the one-click link signs the teacher in once", async ({ page, request }) => {
  const id = runId();
  const { response } = await provisionRequest(request, { externalId: `e2e-${id}`, name: "Login Test Teacher", email: `${E2E_SLUG_PREFIX}${id}@${E2E_EMAIL_DOMAIN}`, plan: "PRO" });
  const teacher = (await response.json()) as Provisioned;

  await page.goto(teacher.loginUrl);
  await page.waitForURL(`**/sites/${teacher.siteId}`);
  // The token left the address bar as soon as the page read it.
  expect(page.url()).not.toContain("#t=");

  await page.context().clearCookies();
  await page.goto(teacher.loginUrl);
  await expect(page.getByText(/expired/i).first()).toBeVisible();
});
