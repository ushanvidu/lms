import type { Metadata } from "next";
import type { LiveClass, SiteContext } from "@/lib/content/site-context";
import type { PublishedPost, SnapshotData } from "@/lib/content/snapshot";
import { formatSlot } from "@/lib/format";
import { localesPresent } from "@/lib/i18n/localized";
import type { Locale } from "@/lib/i18n/locales";
import { clip, docText, levelLabel, plain, shortHash, tidy } from "@/lib/seo/text";

/**
 * Search and share metadata for teacher-site pages (phase 5): titles from localised templates
 * ("{Subject} {Level} Classes in {Town} | {Teacher}"), canonical on the site's real address,
 * hreflang for the languages a page really has plus x-default, Open Graph with the generated
 * share image, and noindex for demo sites and the /s/{slug} preview mirror.
 */

export type SitePage =
  | { kind: "home" }
  | { kind: "class"; cls: LiveClass }
  | { kind: "post"; post: PublishedPost & { body?: Partial<Record<Locale, unknown>> } }
  | { kind: "resource"; resource: SnapshotData["resources"][number] };

/** The context fields metadata needs (SiteContext satisfies it; tests build smaller ones). */
export type SeoContext = Pick<
  SiteContext,
  "site" | "data" | "locale" | "t" | "pick" | "teacherName" | "origin" | "indexable" | "url" | "urlIn" | "classes"
>;

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const DESCRIPTION_MAX = 160;

export function pagePath(page: SitePage): string {
  switch (page.kind) {
    case "home":
      return "/";
    case "class":
      return `/classes/${page.cls.slug}`;
    case "post":
      return `/posts/${page.post.slug}`;
    case "resource":
      return `/resources/${page.resource.slug}`;
  }
}

/**
 * Languages this page really exists in: every enabled language for the home page; for a detail
 * page, the enabled languages its title is written in. Other language URLs still work (they fall
 * back to the default text) but aren't advertised, and their canonical points at a real version.
 */
export function pageLocales(data: SnapshotData, page: SitePage): Locale[] {
  const enabled = data.settings.enabledLocales;
  const title = page.kind === "class" ? page.cls.subject : page.kind === "post" ? page.post.title : page.kind === "resource" ? page.resource.title : null;
  if (!title) return enabled;
  const present = localesPresent(title).filter((l) => enabled.includes(l));
  return present.length ? present : [data.settings.defaultLocale];
}

/** The language whose URL is canonical for this page: this one if it exists, else the default. */
export function canonicalLocale(ctx: Pick<SeoContext, "data" | "locale">, page: SitePage): Locale {
  const locales = pageLocales(ctx.data, page);
  return locales.includes(ctx.locale) ? ctx.locale : locales.includes(ctx.data.settings.defaultLocale) ? ctx.data.settings.defaultLocale : locales[0];
}

/** Subject, level and town for the home templates, in this page's language. */
export function siteTopic(ctx: Pick<SeoContext, "data" | "t" | "pick">): { subject: string; level: string; town: string } {
  const s = ctx.data.settings;
  const subject = plain(s.subjects.map(ctx.pick).filter(Boolean).slice(0, 2).join(" & "));
  const level = s.levels[0] ? levelLabel(s.levels[0], ctx.t) : "";
  // "5 ශ්‍රේණිය ශිෂ්‍යත්වය" already says the level; don't repeat it.
  const levelText = level && !subject.toLowerCase().includes(level.toLowerCase().split(" ")[0]) ? level : "";
  return { subject, level: levelText, town: plain(ctx.pick(s.town)) };
}

export function pageTitle(ctx: SeoContext, page: SitePage): string {
  const { t, pick } = ctx;
  const name = ctx.teacherName;
  switch (page.kind) {
    case "home": {
      const own = plain(pick(ctx.data.settings.seoTitle));
      if (own) return own;
      const topic = siteTopic(ctx);
      if (!topic.subject && !topic.level) {
        const headline = plain(pick(ctx.data.profile.headline));
        return headline ? tidy(t("seo.title.page", { title: headline, name })) : name;
      }
      return tidy(t(topic.town ? "seo.title.home" : "seo.title.homeNoTown", { ...topic, name }));
    }
    case "class":
      return tidy(t("seo.title.class", { subject: plain(pick(page.cls.subject)), batch: plain(pick(page.cls.gradeOrBatch)), type: t(`class.type.${page.cls.type}`), name }));
    case "post":
      return tidy(t("seo.title.page", { title: plain(pick(page.post.title)), name }));
    case "resource":
      return tidy(t("seo.title.page", { title: plain(pick(page.resource.title)), name }));
  }
}

export function pageDescription(ctx: SeoContext, page: SitePage): string {
  const { t, pick } = ctx;
  const name = ctx.teacherName;
  switch (page.kind) {
    case "home": {
      const own = plain(pick(ctx.data.settings.seoDescription));
      if (own) return clip(own, DESCRIPTION_MAX);
      const topic = siteTopic(ctx);
      if (topic.subject && topic.town) return clip(tidy(t("seo.description.home", { ...topic, name })), DESCRIPTION_MAX);
      return clip(pick(ctx.data.profile.bio) || pick(ctx.data.profile.headline) || name, DESCRIPTION_MAX);
    }
    case "class": {
      const own = plain(pick(page.cls.description));
      if (own) return clip(own, DESCRIPTION_MAX);
      return clip(
        tidy(
          t("seo.description.class", {
            subject: plain(pick(page.cls.subject)),
            batch: plain(pick(page.cls.gradeOrBatch)),
            type: t(`class.type.${page.cls.type}`),
            mode: t(`class.mode.${page.cls.mode}`),
            schedule: page.cls.schedule.map((s) => formatSlot(s, t)).join(", "),
            name,
          }),
        ),
        DESCRIPTION_MAX,
      );
    }
    case "post": {
      const own = plain(pick(page.post.excerpt));
      if (own) return clip(own, DESCRIPTION_MAX);
      const body = page.post.body?.[ctx.locale] ?? page.post.body?.[ctx.data.settings.defaultLocale];
      return clip(docText(body) || plain(pick(page.post.title)), DESCRIPTION_MAX);
    }
    case "resource":
      return clip(pick(page.resource.description) || pick(page.resource.title), DESCRIPTION_MAX);
  }
}

/** Share image of a page, versioned by what it shows so WhatsApp and CDNs pick up changes. */
export function shareImageUrl(ctx: SeoContext, page: SitePage): string {
  const locale = canonicalLocale(ctx, page);
  if (page.kind === "post") {
    const v = shortHash([page.post.title, page.post.kind, page.post.cover?.src, ctx.teacherName, ctx.data.settings.themePreset, ctx.data.settings.tokenOverrides]);
    return `${ctx.urlIn(locale, `/posts/${page.post.slug}/og`)}?v=${v}`;
  }
  const s = ctx.data.settings;
  const v = shortHash([ctx.data.profile.name, ctx.data.profile.headline, ctx.data.profile.portrait?.src, s.subjects, s.levels, s.town, s.themePreset, s.tokenOverrides, s.fontPair, ctx.origin]);
  return `${ctx.urlIn(locale, "/og")}?v=${v}`;
}

const OG_LOCALE: Record<Locale, string> = { en: "en_LK", si: "si_LK", ta: "ta_LK" };

export function buildMetadata(ctx: SeoContext, page: SitePage): Metadata {
  const path = pagePath(page);
  const locales = pageLocales(ctx.data, page);
  const canonical = ctx.urlIn(canonicalLocale(ctx, page), path);
  const title = pageTitle(ctx, page);
  const description = pageDescription(ctx, page);
  const defaultLocale = ctx.data.settings.defaultLocale;
  const xDefault = locales.includes(defaultLocale) ? defaultLocale : locales[0];
  const languages =
    locales.length > 1 ? Object.fromEntries([...locales.map((l) => [l, ctx.urlIn(l, path)] as const), ["x-default", ctx.urlIn(xDefault, path)] as const]) : undefined;
  const image = { url: shareImageUrl(ctx, page), ...OG_SIZE, alt: title };
  const ogBase = {
    url: canonical,
    siteName: ctx.teacherName,
    title,
    description,
    locale: OG_LOCALE[ctx.locale],
    alternateLocale: locales.filter((l) => l !== ctx.locale).map((l) => OG_LOCALE[l]),
    images: [image],
  };
  return {
    metadataBase: new URL(ctx.origin),
    title: { absolute: title },
    description,
    alternates: { canonical, ...(languages ? { languages } : {}) },
    openGraph:
      page.kind === "post"
        ? { ...ogBase, type: "article", publishedTime: page.post.publishedAt, authors: [ctx.url("/")] }
        : { ...ogBase, type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
    robots: ctx.indexable ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: false },
  };
}
