import { describe, expect, it, vi } from "vitest";

// The builders are pure; stub the modules that would reach the database or env.
vi.mock("@/lib/db/site-content", () => ({}));
vi.mock("@/lib/db/platform", () => ({}));
vi.mock("@/lib/storage/url", () => ({ assetUrl: (key: string) => `/media/${key}` }));

import { buildSiteContext, type SiteContext } from "@/lib/content/site-context";
import type { LiveClassState, PublishedPost, SnapshotClass, SnapshotData } from "@/lib/content/snapshot";
import type { PublishedSite } from "@/lib/content/queries";
import { buildMetadata, canonicalLocale, pageDescription, pageLocales, pageTitle, shareImageUrl, siteTopic } from "@/lib/seo/metadata";
import { buildJsonLd, serializeJsonLd } from "@/lib/seo/jsonld";
import { robotsTxt, siteLlmsTxt, siteRobots, siteSitemap, sitemapXml, DISALLOW_ALL } from "@/lib/seo/files";
import { napAddressLine, siteNap } from "@/lib/seo/nap";
import { clip, docText, levelLabel, shortHash, tidy } from "@/lib/seo/text";
import { monogram, postCard, siteCard } from "@/lib/og/model";
import { createCopy } from "@/lib/i18n/copy";
import { matchDetailPath, siteNotFoundPath, sitePath } from "@/lib/tenancy/host";

const PLATFORM = "tutorsites.lk";

function cls(id: string, overrides: Partial<SnapshotClass> = {}): SnapshotClass {
  return {
    id,
    slug: `class-${id}`,
    subject: { en: "Combined Maths" },
    gradeOrBatch: { en: `2027 A/L ${id}` },
    description: null,
    syllabus: "LOCAL",
    medium: "EN",
    type: "THEORY",
    mode: "PHYSICAL",
    venueId: "v1",
    schedule: [{ day: 6, start: "08:00", end: "12:00" }],
    startDate: null,
    feeLkr: 3500,
    lmsClassId: null,
    enrollUrl: null,
    ...overrides,
  };
}

function snapshot(overrides: { settings?: Partial<SnapshotData["settings"]>; profile?: Partial<SnapshotData["profile"]>; site?: Partial<SnapshotData["site"]>; classes?: SnapshotClass[]; faqs?: SnapshotData["faqs"]; testimonials?: SnapshotData["testimonials"] } = {}): SnapshotData {
  return {
    version: 1,
    publishedAt: "2026-12-05T10:00:00.000Z",
    site: { id: "site1", slug: "kavindu-maths", plan: "PRO", isDemo: false, ...overrides.site },
    settings: {
      themePreset: "SCHOLAR",
      tokenOverrides: {},
      copyOverrides: {},
      fontPair: null,
      sectionOrder: ["CLASSES", "TESTIMONIALS", "FAQ", "CONTACT"],
      enabledSections: ["HERO", "CLASSES", "TESTIMONIALS", "FAQ", "CONTACT"],
      defaultLocale: "en",
      enabledLocales: ["en", "si"],
      whatsapp: "+94771234567",
      phone: "+94112345678",
      email: "hello@example.com",
      socialLinks: [{ network: "facebook", url: "https://facebook.com/example" }],
      seoTitle: null,
      seoDescription: null,
      googleReviewUrl: null,
      googleBusinessUrl: "https://g.page/example",
      town: { en: "Nugegoda", si: "නුගේගොඩ" },
      district: "Colombo",
      subjects: [{ en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" }],
      levels: ["AL"],
      ...overrides.settings,
    },
    profile: {
      name: { en: "Kavindu Jayasinghe", si: "කවිඳු ජයසිංහ" },
      headline: { en: "A/L Combined Mathematics, mastered *step by step.*" },
      bio: { en: "Twelve years of teaching A/L maths." },
      qualifications: [{ en: "BSc (Eng), University of Ruhuna" }],
      methodPoints: [],
      heroBadge: null,
      stats: [],
      introVideoId: null,
      portrait: null,
      ...overrides.profile,
    },
    venues: [{ id: "v1", name: { en: "Nugegoda hall" }, address: { en: "12 Temple Road" }, town: "Nugegoda", mapUrl: null }],
    classes: overrides.classes ?? [cls("a")],
    results: [],
    testimonials: overrides.testimonials ?? [{ id: "t1", name: "Nethmi R.", batch: "2024", result: "A", quote: { en: "Great teacher" } }],
    resources: [{ id: "r1", slug: "past-papers", title: { en: "Past papers" }, description: null, type: "PDF", href: "/x.pdf", size: 1000, gated: false }],
    videos: [],
    gallery: [],
    faqs: overrides.faqs ?? [{ id: "f1", question: { en: "Do you teach online?" }, answer: { en: "Yes, on Zoom." } }],
  };
}

function context(data: SnapshotData, opts: { locale?: string; siteParam?: string; customDomain?: string | null; domainStatus?: PublishedSite["domainStatus"]; posts?: PublishedPost[] } = {}): SiteContext {
  const site: PublishedSite = { id: data.site.id, slug: data.site.slug, data, version: 3, customDomain: opts.customDomain ?? null, domainStatus: opts.domainStatus ?? "NONE", plan: data.site.plan };
  const live: LiveClassState[] = data.classes.map((c) => ({ id: c.id, seatsLeft: 10, status: "OPEN" }));
  return buildSiteContext({ site, siteParam: opts.siteParam ?? data.site.slug, localeParam: opts.locale ?? "default", live, posts: opts.posts ?? [], platformDomain: PLATFORM, lmsLogin: null });
}

const post: PublishedPost & { body: Record<string, unknown> } = {
  id: "p1",
  slug: "exam-tips",
  kind: "ARTICLE",
  title: { en: "Five exam tips" },
  excerpt: null,
  publishedAt: "2026-12-01T04:30:00.000Z",
  cover: null,
  body: { en: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Sleep well before the paper." }] }] } },
};

describe("text helpers", () => {
  it("clips at a word boundary and tidies empty placeholders", () => {
    expect(clip("alpha beta gamma delta", 15)).toBe("alpha beta…");
    expect(clip("short", 10)).toBe("short");
    expect(tidy("Maths  Classes in  | Kavindu")).toBe("Maths Classes in | Kavindu");
    expect(tidy(" | Kavindu")).toBe("Kavindu");
    expect(tidy("Maths 2027 ()")).toBe("Maths 2027");
  });
  it("reads text out of a Tiptap doc and labels levels", () => {
    expect(docText(post.body.en)).toBe("Sleep well before the paper.");
    expect(levelLabel("AL", createCopy("en"))).toBe("A/L");
    expect(levelLabel("AL", createCopy("si"))).toBe("උසස් පෙළ");
    expect(levelLabel("DIPLOMA", createCopy("en"))).toBe("DIPLOMA");
    expect(shortHash({ a: 1 })).toBe(shortHash({ a: 1 }));
    expect(shortHash({ a: 1 })).not.toBe(shortHash({ a: 2 }));
  });
});

describe("titles and descriptions", () => {
  it("fills the home template in each language", () => {
    expect(pageTitle(context(snapshot()), { kind: "home" })).toBe("Combined Mathematics A/L Classes in Nugegoda | Kavindu Jayasinghe");
    expect(pageTitle(context(snapshot(), { locale: "si" }), { kind: "home" })).toBe("නුගේගොඩ සංයුක්ත ගණිතය උසස් පෙළ පන්ති | කවිඳු ජයසිංහ");
  });
  it("doesn't repeat a level the subject already names, and drops a missing town", () => {
    const data = snapshot({ settings: { defaultLocale: "si", enabledLocales: ["si"], subjects: [{ si: "5 ශ්‍රේණිය ශිෂ්‍යත්වය" }], levels: ["GRADE_5"], town: null }, profile: { name: { si: "දිලානි සේනානායක" } } });
    const ctx = context(data);
    expect(siteTopic(ctx)).toEqual({ subject: "5 ශ්‍රේණිය ශිෂ්‍යත්වය", level: "", town: "" });
    expect(pageTitle(ctx, { kind: "home" })).toBe("5 ශ්‍රේණිය ශිෂ්‍යත්වය පන්ති | දිලානි සේනානායක");
  });
  it("prefers the teacher's own SEO title and description", () => {
    const ctx = context(snapshot({ settings: { seoTitle: { en: "Best *maths* in Nugegoda" }, seoDescription: { en: "x ".repeat(200) } } }));
    expect(pageTitle(ctx, { kind: "home" })).toBe("Best maths in Nugegoda");
    expect(pageDescription(ctx, { kind: "home" }).length).toBeLessThanOrEqual(160);
  });
  it("builds class, post and resource titles", () => {
    const ctx = context(snapshot());
    expect(pageTitle(ctx, { kind: "class", cls: ctx.classes[0] })).toBe("Combined Maths 2027 A/L a (Theory) | Kavindu Jayasinghe");
    expect(pageDescription(ctx, { kind: "class", cls: ctx.classes[0] })).toContain("Saturdays · 8.00 am – 12.00 pm");
    expect(pageTitle(ctx, { kind: "post", post })).toBe("Five exam tips | Kavindu Jayasinghe");
    expect(pageDescription(ctx, { kind: "post", post })).toBe("Sleep well before the paper.");
  });
});

describe("buildMetadata", () => {
  it("puts canonical and hreflang on the verified custom domain", () => {
    const ctx = context(snapshot(), { locale: "si", customDomain: "kavindumaths.lk", domainStatus: "VERIFIED" });
    const meta = buildMetadata(ctx, { kind: "home" });
    expect(meta.alternates?.canonical).toBe("https://kavindumaths.lk/si");
    expect(meta.alternates?.languages).toEqual({ en: "https://kavindumaths.lk/", si: "https://kavindumaths.lk/si", "x-default": "https://kavindumaths.lk/" });
    expect(meta.robots).toMatchObject({ index: true });
    expect(meta.openGraph).toMatchObject({ locale: "si_LK", alternateLocale: ["en_LK"], url: "https://kavindumaths.lk/si" });
    expect(String((meta.openGraph?.images as { url: string }[])[0].url)).toMatch(/^https:\/\/kavindumaths\.lk\/si\/og\?v=\w+$/);
  });
  it("uses the subdomain while a domain is pending, and no hreflang for one language", () => {
    const ctx = context(snapshot({ settings: { enabledLocales: ["en"] } }), { customDomain: "kavindumaths.lk", domainStatus: "PENDING" });
    const meta = buildMetadata(ctx, { kind: "home" });
    expect(meta.alternates).toEqual({ canonical: "https://kavindu-maths.tutorsites.lk/" });
  });
  it("points a fallback-language detail page at the language it exists in", () => {
    const ctx = context(snapshot(), { locale: "si" });
    const page = { kind: "class", cls: ctx.classes[0] } as const;
    expect(pageLocales(ctx.data, page)).toEqual(["en"]);
    expect(canonicalLocale(ctx, page)).toBe("en");
    expect(buildMetadata(ctx, page).alternates).toEqual({ canonical: "https://kavindu-maths.tutorsites.lk/classes/class-a" });
  });
  it("noindexes demo sites and the /s/{slug} mirror", () => {
    expect(buildMetadata(context(snapshot({ site: { isDemo: true } })), { kind: "home" }).robots).toEqual({ index: false, follow: false });
    const mirror = context(snapshot(), { siteParam: "~kavindu-maths" });
    expect(buildMetadata(mirror, { kind: "home" }).robots).toEqual({ index: false, follow: false });
    expect(buildMetadata(mirror, { kind: "home" }).alternates?.canonical).toBe("https://kavindu-maths.tutorsites.lk/");
  });
  it("versions share images by what they show", () => {
    const a = shareImageUrl(context(snapshot()), { kind: "home" });
    const b = shareImageUrl(context(snapshot({ profile: { headline: { en: "New headline" } } })), { kind: "home" });
    expect(a).not.toBe(b);
    expect(shareImageUrl(context(snapshot()), { kind: "post", post })).toMatch(/\/posts\/exam-tips\/og\?v=/);
  });
});

describe("JSON-LD", () => {
  type Node = { "@type": string | string[]; [key: string]: unknown };
  const nodes = (graph: { "@graph": unknown[] }) => graph["@graph"] as Node[];
  const ofType = (graph: { "@graph": unknown[] }, type: string) => nodes(graph).filter((n) => [n["@type"]].flat().includes(type));

  it("describes the teacher and the business with the footer's exact NAP", () => {
    const ctx = context(snapshot());
    const graph = buildJsonLd(ctx, { kind: "home" });
    const nap = siteNap(ctx);
    const [org] = ofType(graph, "LocalBusiness");
    expect(org["@type"]).toEqual(["EducationalOrganization", "LocalBusiness"]);
    expect(org.telephone).toBe(nap.phone);
    expect(org.telephone).toBe("+94 11 234 5678");
    expect(org.address).toMatchObject({ streetAddress: "12 Temple Road", addressLocality: "Nugegoda", addressCountry: "LK" });
    expect(napAddressLine(nap)).toBe("12 Temple Road, Nugegoda");
    expect(org.sameAs).toEqual(["https://facebook.com/example", "https://g.page/example"]);
    expect(ofType(graph, "Person")[0]).toMatchObject({ name: "Kavindu Jayasinghe", worksFor: { "@id": "https://kavindu-maths.tutorsites.lk/#organization" } });
  });
  it("never marks up ratings or reviews, even with testimonials", () => {
    const json = serializeJsonLd(buildJsonLd(context(snapshot()), { kind: "home" }));
    expect(json).not.toMatch(/Review|Rating|ratingValue/);
  });
  it("lists courses only from three classes, and events only for coming start dates", () => {
    const two = buildJsonLd(context(snapshot({ classes: [cls("a"), cls("b")] })), { kind: "home" });
    expect(ofType(two, "ItemList")).toHaveLength(0);
    const three = buildJsonLd(context(snapshot({ classes: [cls("a", { startDate: "2027-01-09" }), cls("b", { startDate: "2026-01-01" }), cls("c", { mode: "ONLINE", feeLkr: null })] })), { kind: "home" });
    const [list] = ofType(three, "ItemList");
    const items = list.itemListElement as { item: Node }[];
    expect(items).toHaveLength(3);
    expect(items[0].item).toMatchObject({ "@type": "Course", provider: { "@id": "https://kavindu-maths.tutorsites.lk/#teacher" }, offers: { price: 3500, priceCurrency: "LKR" } });
    expect(items[0].item.description).toBeTruthy();
    const events = ofType(three, "Event");
    expect(events).toHaveLength(1); // 2026-01-01 is before the publish date
    expect(events[0]).toMatchObject({ startDate: "2027-01-09T08:00:00+05:30", endDate: "2027-01-09T12:00:00+05:30", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode" });
  });
  it("adds FAQPage, breadcrumbs and Article where they belong", () => {
    const ctx = context(snapshot());
    expect(ofType(buildJsonLd(ctx, { kind: "home" }), "FAQPage")[0].mainEntity).toEqual([{ "@type": "Question", name: "Do you teach online?", acceptedAnswer: { "@type": "Answer", text: "Yes, on Zoom." } }]);
    const article = buildJsonLd(ctx, { kind: "post", post });
    expect(ofType(article, "Article")[0]).toMatchObject({ headline: "Five exam tips", datePublished: post.publishedAt, author: { "@id": "https://kavindu-maths.tutorsites.lk/#teacher" } });
    expect((ofType(article, "BreadcrumbList")[0].itemListElement as unknown[]).length).toBe(3);
    expect(ofType(buildJsonLd(ctx, { kind: "home" }), "BreadcrumbList")).toHaveLength(0);
  });
  it("escapes markup so the script can't be closed early", () => {
    const ctx = context(snapshot({ faqs: [{ id: "f", question: { en: "</script><script>alert(1)</script>" }, answer: { en: "a" } }] }));
    expect(serializeJsonLd(buildJsonLd(ctx, { kind: "home" }))).not.toContain("</script>");
  });
});

describe("robots, sitemap and llms.txt", () => {
  it("writes robots.txt for sites, previews and the dashboard", () => {
    expect(robotsTxt(siteRobots(context(snapshot())))).toBe("User-Agent: *\nAllow: /\n\nSitemap: https://kavindu-maths.tutorsites.lk/sitemap.xml\n");
    expect(robotsTxt(siteRobots(context(snapshot({ site: { isDemo: true } }))))).toBe("User-Agent: *\nAllow: /\n");
    expect(robotsTxt(DISALLOW_ALL)).toBe("User-Agent: *\nDisallow: /\n");
  });
  it("lists every page once per language it exists in, with alternates", () => {
    const ctx = context(snapshot());
    const entries = siteSitemap(ctx, [post]);
    expect(entries.map((e) => e.url)).toEqual([
      "https://kavindu-maths.tutorsites.lk/",
      "https://kavindu-maths.tutorsites.lk/si",
      "https://kavindu-maths.tutorsites.lk/classes/class-a",
      "https://kavindu-maths.tutorsites.lk/posts/exam-tips",
      "https://kavindu-maths.tutorsites.lk/resources/past-papers",
    ]);
    expect(entries[0].alternates?.languages).toEqual({ en: "https://kavindu-maths.tutorsites.lk/", si: "https://kavindu-maths.tutorsites.lk/si" });
    const xml = sitemapXml(entries);
    expect(xml).toContain('<xhtml:link rel="alternate" hreflang="si" href="https://kavindu-maths.tutorsites.lk/si" />');
    expect(xml).toContain("<lastmod>2026-12-05T10:00:00.000Z</lastmod>");
    expect(sitemapXml([{ url: "https://x.lk/?a=1&b=2" }])).toContain("<loc>https://x.lk/?a=1&amp;b=2</loc>");
  });
  it("summarises the teacher for AI assistants", () => {
    const text = siteLlmsTxt(context(snapshot()), [post]);
    expect(text).toMatch(/^# Kavindu Jayasinghe\n/);
    expect(text).toContain("## Classes");
    expect(text).toContain("+94 11 234 5678");
    expect(text).toContain("https://kavindu-maths.tutorsites.lk/posts/exam-tips");
    expect(text).toContain("සිංහල: https://kavindu-maths.tutorsites.lk/si");
  });
});

describe("share-image cards", () => {
  it("keeps whole graphemes in the monogram", () => {
    expect(monogram("Kavindu Jayasinghe")).toBe("KJ");
    expect(monogram("ශ්‍රී ලංකා")).toBe("ශ්‍රීලං");
    expect(monogram("க்ஷேத்ரா ராஜன்")).toBe("க்ஷேரா");
    expect(monogram("දිලානි සේනානායක")).toBe("දිසේ");
  });
  it("describes the site and post cards in the page's language", () => {
    const ctx = context(snapshot(), { locale: "si" });
    expect(siteCard(ctx)).toMatchObject({ kind: "site", lang: "si", title: "කවිඳු ජයසිංහ", eyebrow: "සංයුක්ත ගණිතය · උසස් පෙළ", footerLeft: "නුගේගොඩ  ·  kavindu-maths.tutorsites.lk", footerRight: "+94 11 234 5678", serif: true });
    expect(postCard(context(snapshot()), post)).toMatchObject({ kind: "post", title: "Five exam tips", subtitle: "Kavindu Jayasinghe", eyebrow: "Article · 1 Dec 2026" });
  });
});

describe("host paths for SEO files and unknown slugs", () => {
  it("sends root files to the site's route handlers", () => {
    expect(sitePath("kavindu-maths", "/robots.txt")).toBe("/sites/kavindu-maths/robots.txt");
    expect(sitePath("~kavindu-maths", "/sitemap.xml")).toBe("/sites/~kavindu-maths/sitemap.xml");
    expect(sitePath("kavindu-maths", "/llms.txt")).toBe("/sites/kavindu-maths/llms.txt");
    expect(sitePath("kavindu-maths", "/si/robots.txt")).toBe("/sites/kavindu-maths/si/robots.txt");
  });
  it("recognises detail paths and maps them to the site's 404", () => {
    expect(matchDetailPath("/posts/exam-tips")).toEqual({ kind: "posts", slug: "exam-tips", locale: null });
    expect(matchDetailPath("/si/classes/a-l-2027/")).toEqual({ kind: "classes", slug: "a-l-2027", locale: "si" });
    expect(matchDetailPath("/posts/exam-tips/og")).toEqual({ kind: "posts", slug: "exam-tips", locale: null });
    expect(matchDetailPath("/classes/x/og")).toBeNull();
    expect(matchDetailPath("/posts")).toBeNull();
    expect(matchDetailPath("/posts/a/b")).toBeNull();
    expect(matchDetailPath("/posts/%E0%B6")).toBeNull();
    expect(siteNotFoundPath("/sites/kavindu-maths/si/posts/nope")).toBe("/sites/kavindu-maths/si/__not-found");
    expect(siteNotFoundPath("/sites/~kavindu-maths/default/classes/x")).toBe("/sites/~kavindu-maths/default/__not-found");
  });
});
