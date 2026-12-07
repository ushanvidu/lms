import { expect, test } from "@playwright/test";
import { E2E_CRON_SECRET, origins } from "./env";

/** Host routing and security headers, against the seeded demo sites. */

test.describe("host routing", () => {
  test("serves marketing, dashboard and teacher sites by host", async ({ request }) => {
    const marketing = await request.get(`${origins.marketing}/`);
    expect(marketing.status()).toBe(200);
    expect(await marketing.text()).toContain("Your own website for your tuition classes");

    const dashboard = await request.get(`${origins.app}/`, { maxRedirects: 0 });
    expect(dashboard.status()).toBe(307);
    expect(dashboard.headers().location).toContain("/sign-in");

    const site = await request.get(`${origins.site("kavindu-maths")}/`);
    expect(site.status()).toBe(200);
    const html = await site.text();
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain('lang="en"');

    const sinhala = await request.get(`${origins.site("dilani-scholarship")}/`);
    expect(sinhala.status()).toBe(200);
    expect(await sinhala.text()).toContain('lang="si"');
  });

  test("answers 404 with noindex for unknown sites and unknown pages", async ({ request }) => {
    const unknownSite = await request.get(`${origins.site("e2e-nobody-here")}/`);
    expect(unknownSite.status()).toBe(404);
    expect(unknownSite.headers()["x-robots-tag"]).toContain("noindex");

    const unknownPost = await request.get(`${origins.site("kavindu-maths")}/posts/no-such-post`);
    expect(unknownPost.status()).toBe(404);

    // A language the site doesn't offer.
    const tamil = await request.get(`${origins.site("kavindu-maths")}/ta`);
    expect(tamil.status()).toBe(404);
  });

  test("serves robots.txt and sitemap per host", async ({ request }) => {
    const robots = await request.get(`${origins.site("kavindu-maths")}/robots.txt`);
    expect(robots.status()).toBe(200);
    expect(robots.headers()["content-type"]).toContain("text/plain");
    const platform = await request.get(`${origins.marketing}/sitemap.xml`);
    expect(await platform.text()).toContain("/privacy");
  });
});

test.describe("security headers", () => {
  test("teacher sites may only be framed by the dashboard", async ({ request }) => {
    const h = (await request.get(`${origins.site("kavindu-maths")}/`)).headers();
    expect(h["content-security-policy"]).toContain(`frame-ancestors 'self' ${origins.app}`);
    expect(h["content-security-policy"]).toContain("object-src 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"]).toContain("camera=()");
  });

  test("the dashboard can't be framed at all", async ({ request }) => {
    const h = (await request.get(`${origins.app}/sign-in`)).headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-robots-tag"]).toContain("noindex");
  });

  test("API responses are nosniff too", async ({ request }) => {
    const r = await request.post(`${origins.marketing}/api/provision`, { data: "{}" });
    expect(r.status()).toBe(401);
    expect(r.headers()["x-content-type-options"]).toBe("nosniff");
  });

  test("teacher pages run without CSP violations", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (m) => {
      if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text());
    });
    await page.goto(`${origins.site("kavindu-maths")}/`);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.mouse.wheel(0, 4000);
    await page.goto(`${origins.site("dilani-scholarship")}/`);
    await page.getByRole("heading", { level: 1 }).waitFor();
    expect(violations).toEqual([]);
  });
});

test("the maintenance job runs only with the cron secret", async ({ request }) => {
  const url = `${origins.marketing}/api/cron/maintenance`;
  expect((await request.get(url)).status()).toBe(401);
  expect((await request.get(url, { headers: { authorization: "Bearer not-the-secret-000000" } })).status()).toBe(401);
  const ok = await request.get(url, { headers: { authorization: `Bearer ${E2E_CRON_SECRET}` } });
  expect(ok.status()).toBe(200);
  expect(await ok.json()).toMatchObject({ ok: true });
});
