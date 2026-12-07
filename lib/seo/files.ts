import type { MetadataRoute } from "next";
import type { SiteContext } from "@/lib/content/site-context";
import type { PublishedPost } from "@/lib/content/snapshot";
import { formatFee, formatSlot } from "@/lib/format";
import { LOCALE_LABELS } from "@/lib/i18n/locales";
import { canonicalLocale, pageLocales, pagePath, pageDescription, pageTitle, type SitePage } from "@/lib/seo/metadata";
import { napAddressLine, siteNap } from "@/lib/seo/nap";
import { plain } from "@/lib/seo/text";

/**
 * robots.txt, sitemap.xml and llms.txt for one host. Next's robots.ts/sitemap.ts conventions
 * serve one file per app, but every teacher site (and the platform and dashboard hosts) needs
 * its own, so the route handlers call these builders. Types are Next's MetadataRoute types.
 */

// ------------------------------------------------------------------------------ robots.txt

export function robotsTxt(robots: MetadataRoute.Robots): string {
  const rules = Array.isArray(robots.rules) ? robots.rules : [robots.rules];
  const list = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
  const lines: string[] = [];
  for (const rule of rules) {
    for (const agent of list(rule.userAgent ?? "*")) lines.push(`User-Agent: ${agent}`);
    for (const path of list(rule.allow)) lines.push(`Allow: ${path}`);
    for (const path of list(rule.disallow)) lines.push(`Disallow: ${path}`);
    if (rule.crawlDelay !== undefined) lines.push(`Crawl-delay: ${rule.crawlDelay}`);
    lines.push("");
  }
  for (const url of list(robots.sitemap)) lines.push(`Sitemap: ${url}`);
  if (robots.host) lines.push(`Host: ${robots.host}`);
  return `${lines.join("\n").trim()}\n`;
}

/** Hosts that must stay out of search: the dashboard and preview deployments. */
export const DISALLOW_ALL: MetadataRoute.Robots = { rules: { userAgent: "*", disallow: "/" } };

export function siteRobots(ctx: Pick<SiteContext, "origin" | "indexable">): MetadataRoute.Robots {
  // Noindex pages must stay crawlable, or search engines never see the noindex.
  return { rules: { userAgent: "*", allow: "/" }, ...(ctx.indexable ? { sitemap: `${ctx.origin}/sitemap.xml` } : {}) };
}

// ----------------------------------------------------------------------------- sitemap.xml

/** Every public page of a site, once per language it really exists in, with hreflang alternates. */
export function siteSitemap(ctx: SiteContext, posts: PublishedPost[]): MetadataRoute.Sitemap {
  const { data } = ctx;
  const published = data.publishedAt;
  const abs = (src: string) => (/^https?:\/\//.test(src) ? src : `${ctx.origin}${src}`);
  const pages: { page: SitePage; lastModified: string; images: string[] }[] = [
    { page: { kind: "home" }, lastModified: posts[0] && posts[0].publishedAt > published ? posts[0].publishedAt : published, images: data.profile.portrait ? [abs(data.profile.portrait.src)] : [] },
    ...ctx.classes.map((cls) => ({ page: { kind: "class", cls } as const, lastModified: published, images: [] })),
    ...posts.map((post) => ({ page: { kind: "post", post } as const, lastModified: post.publishedAt, images: post.cover ? [abs(post.cover.src)] : [] })),
    ...data.resources.map((resource) => ({ page: { kind: "resource", resource } as const, lastModified: published, images: [] })),
  ];
  return pages.flatMap(({ page, lastModified, images }) => {
    const locales = pageLocales(data, page);
    const path = pagePath(page);
    const languages = locales.length > 1 ? Object.fromEntries(locales.map((l) => [l, ctx.urlIn(l, path)])) : undefined;
    return locales.map((locale) => ({
      url: ctx.urlIn(locale, path),
      lastModified,
      ...(languages ? { alternates: { languages } } : {}),
      ...(images.length ? { images } : {}),
    }));
  });
}

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function sitemapXml(entries: MetadataRoute.Sitemap): string {
  const hasAlternates = entries.some((e) => e.alternates?.languages);
  const hasImages = entries.some((e) => e.images?.length);
  const urls = entries.map((e) => {
    const lines = [`<loc>${xml(e.url)}</loc>`];
    for (const [lang, href] of Object.entries(e.alternates?.languages ?? {})) {
      if (href) lines.push(`<xhtml:link rel="alternate" hreflang="${xml(lang)}" href="${xml(String(href))}" />`);
    }
    for (const image of e.images ?? []) lines.push(`<image:image><image:loc>${xml(image)}</image:loc></image:image>`);
    if (e.lastModified) lines.push(`<lastmod>${new Date(e.lastModified).toISOString()}</lastmod>`);
    if (e.changeFrequency) lines.push(`<changefreq>${e.changeFrequency}</changefreq>`);
    if (e.priority !== undefined) lines.push(`<priority>${e.priority}</priority>`);
    return `<url>\n${lines.join("\n")}\n</url>`;
  });
  const ns = [
    'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    ...(hasAlternates ? ['xmlns:xhtml="http://www.w3.org/1999/xhtml"'] : []),
    ...(hasImages ? ['xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'] : []),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${ns.join(" ")}>\n${urls.join("\n")}\n</urlset>\n`;
}

// -------------------------------------------------------------------------------- llms.txt

/**
 * llms.txt (https://llmstxt.org): a short Markdown summary for AI assistants that answer "who
 * teaches A/L maths in Nugegoda?": the teacher, subjects, classes, how to contact, and links.
 * Written in the page's language (the site's default on /llms.txt).
 */
export function siteLlmsTxt(ctx: SiteContext, posts: PublishedPost[]): string {
  const { data, t, pick } = ctx;
  const s = data.settings;
  const nap = siteNap(ctx);
  const home: SitePage = { kind: "home" };
  const lines: string[] = [`# ${ctx.teacherName}`, "", `> ${pageDescription(ctx, home)}`, ""];
  const headline = plain(pick(data.profile.headline));
  if (headline) lines.push(headline, "");
  const bio = plain(pick(data.profile.bio));
  if (bio) lines.push(bio, "");
  if (data.site.isDemo) lines.push(`_${t("demo.notice")}_`, "");

  const facts = [
    s.subjects.length ? `${t("nav.classes")}: ${s.subjects.map((x) => plain(pick(x))).join(", ")}` : null,
    data.profile.qualifications.length ? data.profile.qualifications.map((q) => plain(pick(q))).join("; ") : null,
    nap.locality ? `${napAddressLine(nap)}${nap.region ? `, ${nap.region}` : ""}, Sri Lanka` : null,
    `${t("lang.label")}: ${s.enabledLocales.map((l) => LOCALE_LABELS[l].english).join(", ")}`,
  ].filter(Boolean);
  if (facts.length) lines.push(...facts.map((f) => `- ${f}`), "");

  if (ctx.classes.length) {
    lines.push(`## ${t("nav.classes")}`, "");
    for (const c of ctx.classes) {
      const page: SitePage = { kind: "class", cls: c };
      const venue = data.venues.find((v) => v.id === c.venueId);
      const detail = [
        t(`class.type.${c.type}`),
        t(`class.mode.${c.mode}`),
        t(`class.medium.${c.medium}`),
        venue ? `${plain(pick(venue.name))}, ${venue.town}` : null,
        c.schedule.map((slot) => formatSlot(slot, t)).join("; "),
        c.feeLkr != null ? `${formatFee(c.feeLkr, t)} ${t("class.perMonth")}` : null,
        c.status === "FULL" ? t("class.full") : null,
      ].filter(Boolean);
      lines.push(`- [${pageTitle(ctx, page)}](${ctx.urlIn(canonicalLocale(ctx, page), pagePath(page))}): ${detail.join(" · ")}`);
    }
    lines.push("");
  }

  const contact = [
    nap.phone ? `${t("cta.call")}: ${nap.phone}` : null,
    s.whatsapp ? `WhatsApp: https://wa.me/${s.whatsapp.replace(/\D/g, "")}` : null,
    nap.email ? `${t("cta.email")}: ${nap.email}` : null,
    `${t("nav.contact")}: ${ctx.url("/")}#contact`,
    ...s.socialLinks.map((l) => `${l.network}: ${l.url}`),
  ].filter(Boolean);
  lines.push(`## ${t("nav.contact")}`, "", ...contact.map((c) => `- ${c}`), "");

  if (posts.length) {
    lines.push(`## ${t("nav.posts")}`, "");
    for (const post of posts) {
      const page: SitePage = { kind: "post", post };
      lines.push(`- [${plain(pick(post.title))}](${ctx.urlIn(canonicalLocale(ctx, page), pagePath(page))}) (${post.publishedAt.slice(0, 10)})`);
    }
    lines.push("");
  }

  const others = s.enabledLocales.filter((l) => l !== ctx.locale);
  if (others.length) {
    lines.push("## Languages", "", ...others.map((l) => `- ${LOCALE_LABELS[l].native}: ${ctx.urlIn(l, "/")}`), "");
  }
  return `${lines.join("\n").trim()}\n`;
}
