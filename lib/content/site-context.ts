import { getDraftSite, getLiveClassState, getLivePosts, getPublishedSite, type PublishedSite } from "@/lib/content/queries";
import { isPreviewOf } from "@/lib/content/preview";
import type { LiveClassState, PublishedPost, SnapshotClass, SnapshotData } from "@/lib/content/snapshot";
import { localePath, whatsappHref, telHref, mailtoHref } from "@/lib/content/links";
import { createCopy, type Translate } from "@/lib/i18n/copy";
import { pickLocalized } from "@/lib/i18n/localized";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import type { ClassStatus, SectionKey } from "@/lib/generated/prisma/enums";
import { lmsLoginUrl } from "@/lib/lms/links";
import { resolveTheme, type ResolvedTheme } from "@/lib/theme/resolve";
import { parseSiteParam, withBasePath } from "@/lib/tenancy/host";
import { canonicalSiteOrigin } from "@/lib/tenancy/route";
import { env } from "@/lib/env";
import { THEME_ID_BY_ENUM } from "@/lib/theme/tokens";

/** URL locale segment: "default" (no prefix, the site's default language) or an explicit locale. */
export const DEFAULT_LOCALE_PARAM = "default";

export type LocaleResolution = { locale: Locale; redirectToUnprefixed: boolean };

/**
 * "/" serves the site's default locale; "/si" and "/ta" serve other enabled locales; a prefix that
 * names the default locale redirects to the unprefixed URL (one URL per page).
 */
export function resolveLocaleParam(param: string, settings: Pick<SnapshotData["settings"], "defaultLocale" | "enabledLocales">): LocaleResolution | null {
  if (param === DEFAULT_LOCALE_PARAM) return { locale: settings.defaultLocale, redirectToUnprefixed: false };
  if (!isLocale(param) || !settings.enabledLocales.includes(param)) return null;
  return { locale: param, redirectToUnprefixed: param === settings.defaultLocale };
}

export type LiveClass = SnapshotClass & { seatsLeft: number | null; status: ClassStatus };

/** Overlay live seat counts and status; classes closed or deleted since the publish drop out. */
export function mergeLiveClasses(classes: SnapshotClass[], live: LiveClassState[]): LiveClass[] {
  const byId = new Map(live.map((l) => [l.id, l]));
  return classes.flatMap((c) => {
    const l = byId.get(c.id);
    return l && (l.status === "OPEN" || l.status === "FULL") ? [{ ...c, seatsLeft: l.seatsLeft, status: l.status }] : [];
  });
}

export const SECTION_ANCHOR: Record<SectionKey, string> = {
  HERO: "top",
  RESULTS_COUNTERS: "at-a-glance",
  ABOUT: "about",
  CLASSES: "classes",
  RESULTS: "results",
  TESTIMONIALS: "testimonials",
  RESOURCES: "resources",
  POSTS: "news",
  VIDEOS: "videos",
  GALLERY: "gallery",
  LOCATIONS: "locations",
  FAQ: "faq",
  CONTACT: "contact",
};

/** Sections that render: in the teacher's order, switched on, and with content. HERO is always first. */
export function visibleSections(data: SnapshotData, classes: LiveClass[], posts: PublishedPost[]): SectionKey[] {
  const has: Record<SectionKey, boolean> = {
    HERO: true,
    RESULTS_COUNTERS: data.profile.stats.length > 0,
    ABOUT: Boolean(data.profile.bio || data.profile.qualifications.length || data.profile.methodPoints.length),
    CLASSES: classes.length > 0,
    RESULTS: data.results.length > 0,
    TESTIMONIALS: data.testimonials.length > 0,
    RESOURCES: data.resources.length > 0,
    POSTS: posts.length > 0,
    VIDEOS: data.videos.length > 0,
    GALLERY: data.gallery.length > 0,
    LOCATIONS: data.venues.length > 0 || classes.some((c) => c.mode !== "PHYSICAL"),
    FAQ: data.faqs.length > 0,
    CONTACT: true, // the enquiry form works even without a phone, WhatsApp or email
  };
  const enabled = new Set(data.settings.enabledSections);
  const order = data.settings.sectionOrder.filter((k) => k !== "HERO" && enabled.has(k) && has[k]);
  return ["HERO", ...order];
}

export type SiteContext = {
  site: PublishedSite;
  data: SnapshotData;
  locale: Locale;
  redirectToUnprefixed: boolean;
  /**
   * The URL named a language the site doesn't offer (e.g. /si on an English-only site). The
   * layout still renders, in the default language, so the page can show the site's own 404.
   */
  localeNotFound: boolean;
  /** "" normally; "/s/{slug}" under the path fallback (lib/tenancy/host.ts). */
  basePath: string;
  /** Where the site lives: https://{verified custom domain} or its subdomain (no trailing slash). */
  origin: string;
  /**
   * Whether search engines may index this page: false for demo sites (fictional people) and for
   * the /s/{slug} path fallback (previews and dev), which only mirrors the real address.
   */
  indexable: boolean;
  /** Dashboard preview (Draft Mode, draft content): drafts are shown and nothing is indexed. */
  preview: boolean;
  t: Translate;
  pick: (value: unknown) => string;
  theme: ResolvedTheme;
  /** Localised internal path, e.g. href("/posts/x") -> "/si/posts/x" on the Sinhala page. */
  href: (path?: string) => string;
  /** The same path in another language (language switch). */
  hrefIn: (locale: Locale, path?: string) => string;
  /** Path in the default language, for the redirect away from an explicit default prefix. */
  unprefixedHref: (path: string) => string;
  /** Absolute canonical URL of `path` in this page's language (canonical, OG, JSON-LD, sitemap). */
  url: (path?: string) => string;
  /** Absolute canonical URL of `path` in another language (hreflang). */
  urlIn: (locale: Locale, path?: string) => string;
  teacherName: string;
  links: { whatsapp: string | null; tel: string | null; mailto: string | null; lmsLogin: string | null };
  classes: LiveClass[];
  posts: PublishedPost[];
  sections: SectionKey[];
};

export type SiteContextInput = {
  site: PublishedSite;
  siteParam: string;
  localeParam: string;
  live: LiveClassState[];
  posts: PublishedPost[];
  platformDomain: string;
  lmsLogin: string | null;
  preview?: boolean;
};

/** Assemble the context from loaded data. Pure (unit-tested); loadSiteContext does the I/O. */
export function buildSiteContext({ site, siteParam, localeParam, live, posts, platformDomain, lmsLogin, preview = false }: SiteContextInput): SiteContext {
  const { basePath } = parseSiteParam(siteParam);
  const { data } = site;
  const resolution = resolveLocaleParam(localeParam, data.settings);
  const resolved = resolution ?? { locale: data.settings.defaultLocale, redirectToUnprefixed: false };
  const { locale } = resolved;
  const t = createCopy(locale, data.settings.copyOverrides);
  const pick = (v: unknown) => pickLocalized(v, locale, data.settings.defaultLocale);
  const classes = mergeLiveClasses(data.classes, live);
  const s = data.settings;
  const origin = canonicalSiteOrigin(site, platformDomain);
  const absolute = (l: Locale, path: string) => {
    const p = localePath(l, s.defaultLocale, path);
    return p === "/" ? `${origin}/` : `${origin}${p}`;
  };
  return {
    site,
    data,
    locale,
    redirectToUnprefixed: resolved.redirectToUnprefixed,
    localeNotFound: resolution === null,
    basePath,
    origin,
    indexable: !data.site.isDemo && basePath === "" && !preview,
    preview,
    t,
    pick,
    theme: resolveTheme({ preset: THEME_ID_BY_ENUM[s.themePreset], ...s.tokenOverrides, fontPair: s.fontPair }),
    href: (path = "/") => withBasePath(basePath, localePath(locale, s.defaultLocale, path)),
    hrefIn: (other, path = "/") => withBasePath(basePath, localePath(other, s.defaultLocale, path)),
    unprefixedHref: (path) => withBasePath(basePath, path),
    url: (path = "/") => absolute(locale, path),
    urlIn: (other, path = "/") => absolute(other, path),
    teacherName: pick(data.profile.name) || data.site.slug,
    links: {
      whatsapp: s.whatsapp ? whatsappHref(s.whatsapp, t("whatsapp.prefill")) : null,
      tel: s.phone ? telHref(s.phone) : null,
      mailto: s.email ? mailtoHref(s.email) : null,
      lmsLogin,
    },
    classes,
    posts,
    sections: visibleSections(data, classes, posts),
  };
}

/** Everything the layout and pages need for one site and locale. Cached reads underneath. */
export async function loadSiteContext(siteParam: string, localeParam: string): Promise<SiteContext | null> {
  const { slug, basePath } = parseSiteParam(siteParam);
  // Preview only on the site's own subdomain (where the preview cookie lives), never on /s/{slug}.
  const preview = basePath === "" && (await isPreviewOf(slug));
  const site = preview ? await getDraftSite(slug) : await getPublishedSite(slug);
  if (!site) return null;
  const [live, posts] = await Promise.all([getLiveClassState(site.id), getLivePosts(site.id, 3)]);
  return buildSiteContext({ site, siteParam, localeParam, live, posts, platformDomain: env().PLATFORM_DOMAIN, lmsLogin: lmsLoginUrl(), preview });
}
