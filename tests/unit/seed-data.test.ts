import { describe, expect, it } from "vitest";
import { DEMO_SITES } from "@/prisma/seed/demo-sites";
import { validateDemoSite } from "@/prisma/seed/validate";

describe("demo seed data", () => {
  it.each(DEMO_SITES.map((s) => [s.slug, s] as const))("%s passes the dashboard's validation", (_slug, site) => {
    expect(() => validateDemoSite(site)).not.toThrow();
  });

  it("matches the brief: two teachers, 3+ classes each, the right towns and languages", () => {
    expect(DEMO_SITES).toHaveLength(2);
    for (const site of DEMO_SITES) expect(site.classes.length).toBeGreaterThanOrEqual(3);

    const [maths, scholarship] = DEMO_SITES;
    expect(maths.settings.town.en).toBe("Nugegoda");
    expect(maths.settings.enabledLocales).toEqual(["en", "si"]);
    expect(scholarship.settings.district).toBe("Kandy");
    expect(scholarship.settings.enabledLocales).toEqual(["si"]);
  });

  it("uses only reserved example contact details", () => {
    for (const site of DEMO_SITES) {
      for (const user of [site.owner, ...site.editors]) expect(user.email).toMatch(/@example\.com$/);
      expect(site.settings.whatsapp).toMatch(/^\+947000/);
    }
  });
});
