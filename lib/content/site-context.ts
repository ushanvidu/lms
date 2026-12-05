import { getLiveClassState, getLivePosts, getPublishedSite, type PublishedSite } from "@/lib/content/queries";
import type { LiveClassState, PublishedPost, SnapshotClass, SnapshotData } from "@/lib/content/snapshot";
import { localePath, whatsappHref, telHref, mailtoHref } from "@/lib/content/links";
import { createCopy, type Translate } from "@/lib/i18n/copy";
import { pickLocalized } from "@/lib/i18n/localized";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import type { ClassStatus, SectionKey } from "@/lib/generated/prisma/enums";
import { lmsLoginUrl } from "@/lib/lms/links";
import { resolveTheme, type ResolvedTheme } from "@/lib/theme/resolve";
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
  t: Translate;
  pick: (value: unknown) => string;
  theme: ResolvedTheme;
  /** Localised internal path, e.g. href("/posts/x") -> "/si/posts/x" on the Sinhala page. */
  href: (path?: string) => string;
  teacherName: string;
  links: { whatsapp: string | null; tel: string | null; mailto: string | null; lmsLogin: string | null };
  classes: LiveClass[];
  posts: PublishedPost[];
  sections: SectionKey[];
};

/** Everything the layout and pages need for one site and locale. Cached reads underneath. */
export async function loadSiteContext(siteParam: string, localeParam: string): Promise<SiteContext | null> {
  const site = await getPublishedSite(siteParam);
  if (!site) return null;
  const { data } = site;
  const resolved = resolveLocaleParam(localeParam, data.settings);
  if (!resolved) return null;
  const [live, posts] = await Promise.all([getLiveClassState(site.id), getLivePosts(site.id, 3)]);
  const { locale } = resolved;
  const t = createCopy(locale, data.settings.copyOverrides);
  const pick = (v: unknown) => pickLocalized(v, locale, data.settings.defaultLocale);
  const classes = mergeLiveClasses(data.classes, live);
  const s = data.settings;
  return {
    site,
    data,
    locale,
    redirectToUnprefixed: resolved.redirectToUnprefixed,
    t,
    pick,
    theme: resolveTheme({ preset: THEME_ID_BY_ENUM[s.themePreset], ...s.tokenOverrides, fontPair: s.fontPair }),
    href: (path = "/") => localePath(locale, s.defaultLocale, path),
    teacherName: pick(data.profile.name) || data.site.slug,
    links: {
      whatsapp: s.whatsapp ? whatsappHref(s.whatsapp, t("whatsapp.prefill")) : null,
      tel: s.phone ? telHref(s.phone) : null,
      mailto: s.email ? mailtoHref(s.email) : null,
      lmsLogin: lmsLoginUrl(),
    },
    classes,
    posts,
    sections: visibleSections(data, classes, posts),
  };
}
