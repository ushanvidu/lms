import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The pure builders import modules that touch the database and env; stub those edges.
vi.mock("@/lib/db/site-content", () => ({}));
vi.mock("@/lib/db/platform", () => ({}));
vi.mock("@/lib/storage/url", () => ({ assetUrl: (key: string) => `/media/${key}` }));

import { buildSnapshotData } from "@/lib/content/publish";
import { mergeLiveClasses, resolveLocaleParam, visibleSections } from "@/lib/content/site-context";
import { bandOf, buildTimetable } from "@/lib/content/timetable";
import { formatPhone, localePath, telHref, whatsappHref } from "@/lib/content/links";
import { parseEnquiry } from "@/lib/validation/lead";
import { RichText, safeHref } from "@/lib/rich-text/render";
import { splitHighlights, stripHighlights } from "@/components/site/highlighted-text";
import { formatBytes, formatDate, formatRank } from "@/lib/format";
import { sitePath } from "@/lib/tenancy/host";
import type { AssetRow, SiteDraft } from "@/lib/db/site-content";

const NOW = new Date("2026-12-05T10:00:00Z");

/** A draft shaped like loadSiteDraft()'s result, with only the columns the builder reads. */
function draft(overrides: Partial<Record<keyof SiteDraft, unknown>> = {}): SiteDraft {
  const base = {
    id: "site1",
    slug: "demo",
    plan: "BASIC",
    isDemo: true,
    settings: {
      themePreset: "SCHOLAR",
      tokenOverrides: { colorway: "not-a-colourway", primary: 42 },
      copyOverrides: { "about.title": { en: "Hello *there*" }, "not.a.key": { en: "x" } },
      fontPair: null,
      sectionOrder: [],
      enabledSections: ["HERO", "CLASSES", "RESULTS", "TESTIMONIALS", "RESOURCES", "FAQ", "CONTACT"],
      defaultLocale: "en",
      enabledLocales: ["en", "si"],
      whatsapp: "+94771234567",
      phone: null,
      email: null,
      socialLinks: [{ network: "facebook", url: "https://facebook.com/x" }, { bogus: true }],
      seoTitle: null,
      seoDescription: null,
      googleReviewUrl: null,
      googleBusinessUrl: null,
      town: { en: "Galle" },
      district: null,
      subjects: [{ en: "Maths" }, "not localized"],
      levels: [],
    },
    profile: {
      name: { en: "Test Teacher" },
      headline: { en: "Headline" },
      bio: null,
      qualifications: [],
      methodPoints: [{ title: { en: "One" }, body: { en: "Body" } }, { title: 5 }],
      heroBadge: null,
      stats: [{ value: 12, label: { en: "years" } }],
      introVideoId: null,
      portraitAssetId: "a-noDims",
    },
    venues: [],
    classes: [
      {
        id: "c1",
        slug: "c-one",
        subject: { en: "Maths" },
        gradeOrBatch: { en: "2027 A/L" },
        description: null,
        syllabus: "LOCAL",
        medium: "SI",
        type: "THEORY",
        mode: "ONLINE",
        venueId: null,
        schedule: [{ day: 6, start: "08:00", end: "12:00" }],
        startDate: null,
        feeLkr: 3000,
        lmsClassId: null,
        enrollUrl: null,
      },
      { id: "c2", slug: "c-two", subject: "broken", gradeOrBatch: { en: "x" }, schedule: [] },
    ],
    results: [
      { id: "r1", year: 2025, exam: { en: "A/L" }, studentName: "A", school: null, rankType: "ISLAND", rank: 1, grade: "A", zScore: 2.771, photoAssetId: "a-photo", consentGiven: false, verified: true },
      { id: "r2", year: 2025, exam: { en: "A/L" }, studentName: "B", school: null, rankType: null, rank: null, grade: null, zScore: null, photoAssetId: "a-photo", consentGiven: true, verified: false },
    ],
    testimonials: [{ id: "t1", name: "N", batch: null, result: null, quote: { en: "Great" } }],
    resources: [
      { id: "res1", slug: "open", title: { en: "Open" }, description: null, type: "LINK", url: "https://example.com/p", assetId: null, size: null, gated: false },
      { id: "res2", slug: "gated", title: { en: "Gated" }, description: null, type: "PDF", url: "https://example.com/secret.pdf", assetId: null, size: 1000, gated: true },
    ],
    videos: [
      { id: "v1", youtubeId: "dQw4w9WgXcQ", title: { en: "Ok" }, description: null },
      { id: "v2", youtubeId: "javascript:alert(1)", title: { en: "Bad" }, description: null },
    ],
    gallery: [],
    faqs: [{ id: "f1", question: { en: "Q?" }, answer: { en: "A." } }],
    ...overrides,
  };
  return base as unknown as SiteDraft;
}

const ASSETS = [
  { id: "a-photo", key: "sites/site1/p.jpg", width: 400, height: 500, alt: { en: "Photo" }, blurDataUrl: null },
  { id: "a-noDims", key: "sites/site1/portrait.jpg", width: null, height: null, alt: null, blurDataUrl: null },
] as unknown as AssetRow[];

describe("buildSnapshotData", () => {
  const data = buildSnapshotData(draft(), ASSETS, NOW);

  it("stamps version and publish time", () => {
    expect(data.version).toBe(1);
    expect(data.publishedAt).toBe(NOW.toISOString());
  });

  it("drops invalid settings instead of publishing them", () => {
    expect(data.settings.tokenOverrides).toEqual({});
    expect(data.settings.copyOverrides).toEqual({}); // one unknown key fails the whole record
    expect(data.settings.socialLinks).toEqual([]);
    expect(data.settings.subjects).toEqual([{ en: "Maths" }]);
    expect(data.settings.sectionOrder.length).toBeGreaterThan(0); // falls back to the default order
  });

  it("keeps only valid content rows", () => {
    expect(data.classes.map((c) => c.slug)).toEqual(["c-one"]);
    expect(data.profile.methodPoints).toHaveLength(1);
    expect(data.videos.map((v) => v.id)).toEqual(["v1"]);
  });

  it("formats z-scores with four decimals", () => {
    expect(data.results[0].zScore).toBe("2.7710");
  });

  it("shows a student photo only with consent", () => {
    expect(data.results[0].photo).toBeNull();
    expect(data.results[1].photo?.src).toBe("/media/sites/site1/p.jpg");
  });

  it("never publishes the link of a gated resource", () => {
    expect(data.resources.find((r) => r.slug === "open")?.href).toBe("https://example.com/p");
    const gated = data.resources.find((r) => r.slug === "gated");
    expect(gated?.href).toBeNull();
    expect(JSON.stringify(data)).not.toContain("secret.pdf");
  });

  it("skips images without dimensions (they would shift layout)", () => {
    expect(data.profile.portrait).toBeNull();
  });
});

describe("resolveLocaleParam", () => {
  const settings = { defaultLocale: "si" as const, enabledLocales: ["si" as const, "en" as const] };
  it("maps the internal 'default' param to the site's default locale", () => {
    expect(resolveLocaleParam("default", settings)).toEqual({ locale: "si", redirectToUnprefixed: false });
  });
  it("redirects an explicit prefix for the default locale", () => {
    expect(resolveLocaleParam("si", settings)).toEqual({ locale: "si", redirectToUnprefixed: true });
  });
  it("serves other enabled locales and rejects the rest", () => {
    expect(resolveLocaleParam("en", settings)).toEqual({ locale: "en", redirectToUnprefixed: false });
    expect(resolveLocaleParam("ta", settings)).toBeNull();
    expect(resolveLocaleParam("fr", settings)).toBeNull();
  });
});

describe("mergeLiveClasses and visibleSections", () => {
  const data = buildSnapshotData(draft(), ASSETS, NOW);

  it("applies live seats and hides classes the LMS closed", () => {
    expect(mergeLiveClasses(data.classes, [{ id: "c1", seatsLeft: 3, status: "FULL" }])).toMatchObject([{ id: "c1", seatsLeft: 3, status: "FULL" }]);
    expect(mergeLiveClasses(data.classes, [{ id: "c1", seatsLeft: 3, status: "CLOSED" }])).toEqual([]);
    expect(mergeLiveClasses(data.classes, [])).toEqual([]);
  });

  it("puts the hero first and hides disabled or empty sections", () => {
    const classes = mergeLiveClasses(data.classes, [{ id: "c1", seatsLeft: 10, status: "OPEN" }]);
    const sections = visibleSections(data, classes, []);
    expect(sections[0]).toBe("HERO");
    expect(sections).toContain("CLASSES");
    expect(sections).toContain("CONTACT");
    expect(sections).not.toContain("POSTS"); // no posts
    expect(sections).not.toContain("GALLERY"); // empty and disabled
    expect(sections).not.toContain("ABOUT"); // disabled
    expect(visibleSections(data, [], [])).not.toContain("CLASSES");
  });
});

describe("timetable", () => {
  it("bands start times", () => {
    expect(bandOf("08:00")).toBe("morning");
    expect(bandOf("13:30")).toBe("afternoon");
    expect(bandOf("18:30")).toBe("evening");
  });

  it("builds rows per band with Monday-first day cells", () => {
    const rows = buildTimetable([
      { item: "a", schedule: [{ day: 6, start: "08:00", end: "12:00" }, { day: 0, start: "08:00", end: "11:00" }] },
      { item: "b", schedule: [{ day: 3, start: "18:30", end: "21:30" }] },
    ]);
    expect(rows.map((r) => r.band)).toEqual(["morning", "evening"]);
    expect(rows[0]).toMatchObject({ start: "08:00", end: "12:00" });
    expect(rows[0].cells[5].map((e) => e.item)).toEqual(["a"]); // Saturday
    expect(rows[0].cells[6].map((e) => e.item)).toEqual(["a"]); // Sunday is last
    expect(rows[1].cells[2].map((e) => e.item)).toEqual(["b"]); // Wednesday
  });
});

describe("links", () => {
  it("builds WhatsApp, tel and display numbers", () => {
    expect(whatsappHref("+94 77 123 4567", "Hi & hello")).toBe("https://wa.me/94771234567?text=Hi%20%26%20hello");
    expect(telHref("+94771234567")).toBe("tel:+94771234567");
    expect(formatPhone("+94771234567")).toBe("+94 77 123 4567");
    expect(formatPhone("+447700900123")).toBe("+447700900123");
  });

  it("prefixes only non-default locales", () => {
    expect(localePath("en", "en", "/")).toBe("/");
    expect(localePath("si", "en", "/")).toBe("/si");
    expect(localePath("ta", "en", "/posts/x")).toBe("/ta/posts/x");
    expect(localePath("si", "si", "/posts/x")).toBe("/posts/x");
  });

  it("maps a site request to its internal route", () => {
    expect(sitePath("kavindu", "/")).toBe("/sites/kavindu/default");
    expect(sitePath("kavindu", "/si")).toBe("/sites/kavindu/si");
    expect(sitePath("kavindu", "/si/posts/x")).toBe("/sites/kavindu/si/posts/x");
    expect(sitePath("kavindu", "/posts/x")).toBe("/sites/kavindu/default/posts/x");
    expect(sitePath("kavindu", "/english")).toBe("/sites/kavindu/default/english");
  });
});

describe("highlights", () => {
  it("splits *marked* words", () => {
    expect(splitHighlights("Maths, mastered *step by step.*")).toEqual([
      { text: "Maths, mastered ", highlight: false },
      { text: "step by step.", highlight: true },
    ]);
    expect(stripHighlights("a *b* c * d")).toBe("a b c  d");
  });
});

describe("enquiry form", () => {
  const form = (fields: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ siteId: "site1", locale: "en", ...fields })) f.set(k, v);
    return f;
  };

  it("accepts a name and a Sri Lankan number", () => {
    const r = parseEnquiry(form({ name: "  Parent ", phone: "077 123 4567", message: "" }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toMatchObject({ name: "Parent", message: undefined });
  });

  it("reports the invalid fields", () => {
    const r = parseEnquiry(form({ name: "", phone: "12345" }));
    expect(r).toEqual({ ok: false, fields: ["name", "phone"] });
  });
});

describe("rich text", () => {
  it("allows only safe link protocols", () => {
    expect(safeHref("https://example.com")).toBe("https://example.com");
    expect(safeHref("tel:+94771234567")).toBe("tel:+94771234567");
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref(" data:text/html,x")).toBeNull();
  });

  it("renders whitelisted nodes and drops the rest", () => {
    const html = renderToStaticMarkup(
      createElement(RichText, {
        doc: {
          content: [
            { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Title" }] },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "<b>x</b> " },
                { type: "text", text: "bad", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] },
              ],
            },
            { type: "iframe", attrs: { src: "https://evil.example" } },
          ],
        },
      }),
    );
    expect(html).toContain("<h2>Title</h2>"); // the page's h1 is the post title
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("iframe");
  });
});

describe("format", () => {
  it("formats dates in Sri Lanka time", () => {
    expect(formatDate("2026-11-24T20:00:00Z", "en")).toBe("25 Nov 2026"); // 01:30 next day in Colombo
  });
  it("adds English ordinal suffixes only", () => {
    expect(formatRank(1, "en")).toEqual({ number: "1", suffix: "st" });
    expect(formatRank(12, "en")).toEqual({ number: "12", suffix: "th" });
    expect(formatRank(23, "en")).toEqual({ number: "23", suffix: "rd" });
    expect(formatRank(3, "si")).toEqual({ number: "3", suffix: "" });
  });
  it("formats file sizes", () => {
    expect(formatBytes(3_200_000)).toBe("3.2 MB");
    expect(formatBytes(860_000)).toBe("860 KB");
    expect(formatBytes(12)).toBe("1 KB");
  });
});
