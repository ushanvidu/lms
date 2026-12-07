import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { E2E_SLUG_PREFIX, origins } from "./env";
import { provisionTeacher, publish, runId, setHeadline, signIn, type Provisioned } from "./helpers";
import { sql } from "./db";

/**
 * A teacher's journey on fresh sites: publish → cache invalidation, language switch, enquiry,
 * custom-domain redirect, tenant isolation and axe on all four themes. One signed-in page per
 * teacher is shared by the tests of this file (serial).
 */
test.describe.configure({ mode: "serial" });

let teacher: Provisioned;
let other: Provisioned;
let page: Page;
let otherPage: Page;

async function signedInPage(browser: Browser, t: Provisioned): Promise<Page> {
  const p = await (await browser.newContext()).newPage();
  await signIn(p, t);
  return p;
}

/** SQL edits write no audit entry; this one tells the dashboard there is something to publish. */
async function markEdited(siteId: string) {
  await sql(`INSERT INTO "AuditLog" (id, "siteId", action, entity, "createdAt") VALUES ($1, $2, 'edit.settings.theme', 'SiteSettings', now())`, [`e2e${runId()}${runId()}`, siteId]);
}

test.beforeAll(async ({ browser, request }) => {
  teacher = await provisionTeacher(request);
  // Two languages, so the language switch has somewhere to go.
  await sql(`UPDATE "SiteSettings" SET "enabledLocales" = '{en,si}' WHERE "siteId" = $1`, [teacher.siteId]);
  page = await signedInPage(browser, teacher);
});

test.afterAll(async () => {
  await page?.context().close();
  await otherPage?.context().close();
});

test("publish freezes the draft, and the next publish replaces the cached page", async ({ request }) => {
  const site = origins.site(teacher.slug);
  // Draft sites aren't public.
  expect((await request.get(`${site}/`)).status()).toBe(404);

  await setHeadline(teacher.siteId, "First headline for the e2e test");
  await publish(page, teacher.siteId);
  await expect.poll(async () => (await request.get(`${site}/`)).text()).toContain("First headline for the e2e test");

  // A draft edit doesn't reach the public page...
  await setHeadline(teacher.siteId, "Second headline after publishing");
  await markEdited(teacher.siteId);
  expect(await (await request.get(`${site}/`)).text()).toContain("First headline for the e2e test");

  // ...until Publish, which invalidates the cached page at once.
  await page.reload();
  await publish(page, teacher.siteId);
  const html = await (await request.get(`${site}/`)).text();
  expect(html).toContain("Second headline after publishing");
  expect(html).not.toContain("First headline for the e2e test");
});

test("the language switch moves between /si and the default language", async () => {
  const visitor = await (await page.context().browser()!.newContext()).newPage();
  await visitor.goto(`${origins.site(teacher.slug)}/`);
  await expect(visitor.locator("html")).toHaveAttribute("lang", "en");
  await visitor.locator('a[hreflang="si"]:visible').first().click();
  await visitor.waitForURL(`${origins.site(teacher.slug)}/si`);
  await expect(visitor.locator("html")).toHaveAttribute("lang", "si");
  await expect(visitor.getByRole("heading", { level: 1 })).toContainText("සිං Second headline");
  await visitor.locator('a[hreflang="en"]:visible').first().click();
  await visitor.waitForURL(`${origins.site(teacher.slug)}/`);
  await expect(visitor.locator("html")).toHaveAttribute("lang", "en");
  // An explicit /en prefix goes to the unprefixed address.
  const response = await visitor.request.get(`${origins.site(teacher.slug)}/en`, { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  await visitor.context().close();
});

test("an enquiry from the public site lands in the teacher's inbox", async () => {
  const visitor = await (await page.context().browser()!.newContext()).newPage();
  await visitor.goto(`${origins.site(teacher.slug)}/#contact`);
  await visitor.getByLabel(/Your name/).fill("E2E Parent");
  await visitor.getByLabel(/Phone or WhatsApp/).fill("12345");
  await visitor.getByRole("button", { name: "Send enquiry" }).click();
  // Invalid phone: the error shows and what was typed stays.
  await expect(visitor.getByText("Please enter a Sri Lankan phone number")).toBeVisible();
  await expect(visitor.getByLabel(/Your name/)).toHaveValue("E2E Parent");
  await visitor.getByLabel(/Phone or WhatsApp/).fill("0712345678");
  await visitor.getByRole("button", { name: "Send enquiry" }).click();
  await expect(visitor.getByRole("status")).toContainText("Thank you");
  await visitor.context().close();

  await page.goto(`${origins.app}/sites/${teacher.siteId}/leads`);
  await expect(page.getByText("E2E Parent")).toBeVisible();
});

test("a verified custom domain becomes the address: the subdomain redirects to it", async ({ browser, request }) => {
  other = await provisionTeacher(request);
  const domain = `${other.slug}.test`;
  await sql(`UPDATE "Site" SET "customDomain" = $2, "domainStatus" = 'VERIFIED' WHERE id = $1`, [other.siteId, domain]);
  otherPage = await signedInPage(browser, other);
  await publish(otherPage, other.siteId);

  const redirect = await request.get(`${origins.site(other.slug)}/classes?x=1`, { maxRedirects: 0 });
  expect(redirect.status()).toBe(301);
  expect(redirect.headers().location).toBe(`${origins.custom(domain)}/classes?x=1`);

  const visitor = await (await browser.newContext()).newPage();
  const response = await visitor.goto(`${origins.custom(domain)}/`);
  expect(response?.status()).toBe(200);
  expect(response?.headers()["strict-transport-security"]).toBeUndefined(); // http in tests
  await expect(visitor.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`^${origins.custom(domain)}/?$`));
  // The www twin goes to the registered domain (through the browser: only Chromium maps *.test).
  const twin = await visitor.goto(`${origins.custom(`www.${domain}`)}/`);
  expect(twin?.request().redirectedFrom()).not.toBeNull();
  expect((await twin?.request().redirectedFrom()?.response())?.status()).toBe(301);
  expect(visitor.url()).toBe(`${origins.custom(domain)}/`);
  await visitor.context().close();
});

test("a teacher can't reach another teacher's site", async () => {
  // Signed in as `other`: every way into `teacher`'s site is "not found" and shows nothing of it.
  // Dashboard pages check access inside a streamed <Suspense>, so their status stays 200 (the
  // not-found screen replaces the content, and app.* is noindex); route handlers answer a real 404.
  for (const path of ["", "/activity", "/leads", "/profile"]) {
    await otherPage.goto(`${origins.app}/sites/${teacher.siteId}${path}`);
    await expect(otherPage.getByText("This page could not be found.")).toBeVisible();
    const html = await otherPage.content();
    expect(html).not.toContain(teacher.slug);
    expect(html).not.toContain("E2E Parent");
  }

  const api = otherPage.request;
  const csv = await api.get(`${origins.app}/sites/${teacher.siteId}/leads/export`);
  expect(csv.status()).toBe(404);
  const upload = await api.post(`${origins.app}/api/sites/${teacher.siteId}/assets`, {
    headers: { origin: origins.app },
    multipart: { use: "document", file: { name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF\n") } },
  });
  expect(upload.status()).toBe(404);
  const consent = await api.get(`${origins.app}/sites/${teacher.siteId}/results/consent-form`);
  expect(consent.status()).toBe(404);

  // The teacher's own pages still work for them.
  expect((await page.goto(`${origins.app}/sites/${teacher.siteId}/activity`))?.status()).toBe(200);
  await expect(page.getByText("Published the site").first()).toBeVisible();
  const own = await page.request.get(`${origins.app}/sites/${teacher.siteId}/results/consent-form?lang=si`);
  expect(own.status()).toBe(200);
  expect(await own.text()).toContain('lang="si"');
});

const THEMES = ["SCHOLAR", "CHALKBOARD", "BRIGHT_MINDS", "EXAM_PRO"] as const;
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

for (const preset of THEMES) {
  test(`no axe violations in the ${preset} theme (home, si home, privacy)`, async ({ browser }) => {
    await sql(`UPDATE "SiteSettings" SET "themePreset" = $2 WHERE "siteId" = $1`, [teacher.siteId, preset]);
    await markEdited(teacher.siteId);
    await page.goto(`${origins.app}/sites/${teacher.siteId}`);
    await publish(page, teacher.siteId);

    const visitor = await (await browser.newContext()).newPage();
    for (const path of ["/", "/si", "/privacy"]) {
      await visitor.goto(`${origins.site(teacher.slug)}${path}`);
      await expect(visitor.locator("body")).toHaveAttribute("data-theme", preset.toLowerCase().replace("_", "-"));
      const result = await new AxeBuilder({ page: visitor }).withTags(WCAG).analyze();
      expect(result.violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    }
    await visitor.context().close();
  });
}

test("no axe violations on the seeded demo sites", async ({ page: visitor }) => {
  for (const url of [`${origins.site("kavindu-maths")}/`, `${origins.site("dilani-scholarship")}/`]) {
    await visitor.goto(url);
    const result = await new AxeBuilder({ page: visitor }).withTags(WCAG).analyze();
    expect(result.violations.map((v) => `${url} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }
});

test("all e2e sites use the test prefix", async () => {
  expect(teacher.slug.startsWith(E2E_SLUG_PREFIX) && other.slug.startsWith(E2E_SLUG_PREFIX)).toBe(true);
});
