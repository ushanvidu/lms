import type { LiveClass, SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import type { ClassMode, Medium } from "@/lib/generated/prisma/enums";
import type { Locale } from "@/lib/i18n/locales";
import { formatFee } from "@/lib/format";
import { canonicalLocale, pageDescription, pagePath, pageTitle, shareImageUrl, type SeoContext, type SitePage } from "@/lib/seo/metadata";
import { siteNap } from "@/lib/seo/nap";
import { clip, docText, plain, tidy } from "@/lib/seo/text";

/**
 * One JSON-LD @graph per page (phase 5 brief), built from the published snapshot:
 *
 *   every page   Person (the teacher), EducationalOrganization + LocalBusiness (NAP identical to
 *                the footer, sameAs = social links), WebSite, WebPage
 *   home         ItemList of Course when 3+ classes are shown; Event per batch start date;
 *                VideoObject per video; FAQPage for the FAQ (for meaning: Google no longer shows
 *                FAQ rich results)
 *   class page   Course (+ Event for its start date), BreadcrumbList
 *   post page    Article, BreadcrumbList
 *   resource     BreadcrumbList
 *
 * Deliberately absent: ratings and reviews. Testimonials are the teacher's own selection, so
 * marking them up as reviews or an AggregateRating would break Google's self-serving review rule.
 */

type Thing = { [key: string]: unknown };
export type JsonLdGraph = { "@context": "https://schema.org"; "@graph": Thing[] };

export type JsonLdContext = SeoContext & Pick<SiteContext, "sections">;

const SCHEMA = "https://schema.org/";
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const MEDIUM_LANGUAGE: Record<Medium, Locale> = { SI: "si", EN: "en", TA: "ta" };
const COURSE_MODE: Record<ClassMode, string> = { PHYSICAL: "Onsite", ONLINE: "Online", HYBRID: "Blended" };
const ATTENDANCE: Record<ClassMode, string> = {
  PHYSICAL: `${SCHEMA}OfflineEventAttendanceMode`,
  ONLINE: `${SCHEMA}OnlineEventAttendanceMode`,
  HYBRID: `${SCHEMA}MixedEventAttendanceMode`,
};
/** Classes run on Sri Lanka time. */
const COLOMBO_OFFSET = "+05:30";

/** Drop undefined/null/empty values so the output only states what we know. */
function compact<T extends Thing>(thing: T): T {
  return Object.fromEntries(
    Object.entries(thing).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)),
  ) as T;
}

/** Inline-safe JSON for a <script type="application/ld+json"> (Next.js JSON-LD guide). */
export function serializeJsonLd(graph: JsonLdGraph): string {
  return JSON.stringify(graph).replace(/</g, "\\u003c");
}

export function buildJsonLd(ctx: JsonLdContext, page: SitePage): JsonLdGraph {
  const { data, t, pick } = ctx;
  const s = data.settings;
  const origin = ctx.origin;
  const abs = (src: string) => (/^https?:\/\//.test(src) ? src : `${origin}${src.startsWith("/") ? "" : "/"}${src}`);
  const ids = { teacher: `${origin}/#teacher`, org: `${origin}/#organization`, website: `${origin}/#website` };
  const home = ctx.urlIn(s.defaultLocale, "/");
  const path = pagePath(page);
  const canonical = ctx.urlIn(canonicalLocale(ctx, page), path);
  const pageId = `${canonical}#webpage`;
  const shareImage = shareImageUrl(ctx, page);
  const portrait = data.profile.portrait ? abs(data.profile.portrait.src) : null;
  const sameAs = [...s.socialLinks.map((l) => l.url), s.googleBusinessUrl].filter((u): u is string => Boolean(u));
  const nap = siteNap(ctx);

  const venuePlace = (venueId: string | null): Thing | null => {
    const v = data.venues.find((x) => x.id === venueId);
    if (!v) return null;
    return compact({
      "@type": "Place",
      name: plain(pick(v.name)),
      address: compact({ "@type": "PostalAddress", streetAddress: plain(pick(v.address)), addressLocality: v.town, addressRegion: s.district, addressCountry: "LK" }),
      hasMap: v.mapUrl,
    });
  };
  const classUrl = (c: LiveClass) => ctx.urlIn(canonicalLocale(ctx, { kind: "class", cls: c }), `/classes/${c.slug}`);
  const className = (c: LiveClass) => tidy(`${plain(pick(c.subject))} ${plain(pick(c.gradeOrBatch))}`);
  const offer = (c: LiveClass): Thing | null =>
    c.feeLkr == null
      ? null
      : {
          "@type": "Offer",
          price: c.feeLkr,
          priceCurrency: "LKR",
          category: "Paid",
          url: classUrl(c),
          availability: `${SCHEMA}${c.status === "FULL" ? "SoldOut" : "InStock"}`,
        };

  const course = (c: LiveClass): Thing => {
    const vars = { subject: plain(pick(c.subject)), batch: plain(pick(c.gradeOrBatch)), type: t(`class.type.${c.type}`), mode: t(`class.mode.${c.mode}`) };
    return compact({
      "@type": "Course",
      "@id": `${classUrl(c)}#course`,
      name: className(c),
      description: clip(pick(c.description) || tidy(t("seo.courseDescription", vars)), 300),
      url: classUrl(c),
      provider: { "@id": ids.teacher },
      inLanguage: MEDIUM_LANGUAGE[c.medium],
      educationalLevel: vars.batch,
      offers: offer(c),
      hasCourseInstance: [
        compact({
          "@type": "CourseInstance",
          courseMode: COURSE_MODE[c.mode],
          instructor: { "@id": ids.teacher },
          location: c.mode === "ONLINE" ? null : venuePlace(c.venueId),
          startDate: c.startDate?.slice(0, 10),
          courseSchedule: c.schedule.map((slot) => ({
            "@type": "Schedule",
            repeatFrequency: "P1W",
            byDay: `${SCHEMA}${DAYS[slot.day]}`,
            startTime: slot.start,
            endTime: slot.end,
            scheduleTimezone: "Asia/Colombo",
          })),
        }),
      ],
    });
  };

  /**
   * A batch's first class. Only start dates on or after the publish date: the page is cached
   * until the next publish, so "today" isn't known here.
   */
  const firstClassEvent = (c: LiveClass): Thing | null => {
    if (!c.startDate || c.startDate.slice(0, 10) < data.publishedAt.slice(0, 10)) return null;
    const date = c.startDate.slice(0, 10);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const slot = c.schedule.find((x) => x.day === weekday);
    const vars = { subject: plain(pick(c.subject)), batch: plain(pick(c.gradeOrBatch)) };
    const place = venuePlace(c.venueId);
    const virtual = { "@type": "VirtualLocation", url: classUrl(c) };
    return compact({
      "@type": "Event",
      "@id": `${classUrl(c)}#first-class`,
      name: tidy(t("seo.firstClass", vars)),
      description: pageDescription(ctx, { kind: "class", cls: c }),
      startDate: slot ? `${date}T${slot.start}:00${COLOMBO_OFFSET}` : date,
      endDate: slot ? `${date}T${slot.end}:00${COLOMBO_OFFSET}` : null,
      eventStatus: `${SCHEMA}EventScheduled`,
      eventAttendanceMode: ATTENDANCE[c.mode],
      location: c.mode === "ONLINE" || !place ? virtual : c.mode === "HYBRID" ? [place, virtual] : place,
      organizer: { "@id": ids.teacher },
      image: [shareImage],
      offers: offer(c),
      inLanguage: MEDIUM_LANGUAGE[c.medium],
    });
  };

  const fees = ctx.classes.map((c) => c.feeLkr).filter((f): f is number => f != null);
  const priceRange = fees.length ? (Math.min(...fees) === Math.max(...fees) ? formatFee(fees[0], t) : `${formatFee(Math.min(...fees), t)} – ${formatFee(Math.max(...fees), t)}`) : null;

  const teacher = compact({
    "@type": "Person",
    "@id": ids.teacher,
    name: ctx.teacherName,
    url: home,
    image: portrait,
    description: clip(pick(data.profile.bio), 300),
    knowsAbout: s.subjects.map((x) => plain(pick(x))).filter(Boolean),
    hasCredential: data.profile.qualifications.map((q) => ({ "@type": "EducationalOccupationalCredential", name: plain(pick(q)) })),
    worksFor: { "@id": ids.org },
    sameAs,
  });

  const organization = compact({
    "@type": ["EducationalOrganization", "LocalBusiness"],
    "@id": ids.org,
    name: nap.name,
    url: home,
    image: portrait ?? ctx.urlIn(s.defaultLocale, "/og"),
    description: clip(pick(data.profile.headline) || pick(data.profile.bio), 300),
    telephone: nap.phone,
    email: nap.email,
    address: compact({ "@type": "PostalAddress", streetAddress: nap.street, addressLocality: nap.locality, addressRegion: nap.region, addressCountry: "LK" }),
    hasMap: nap.mapUrl,
    areaServed: [...new Set(data.venues.map((v) => v.town))],
    priceRange,
    founder: { "@id": ids.teacher },
    sameAs,
  });

  const website = compact({
    "@type": "WebSite",
    "@id": ids.website,
    url: `${origin}/`,
    name: ctx.teacherName,
    inLanguage: s.enabledLocales,
    publisher: { "@id": ids.org },
  });

  const breadcrumb = (sectionKey: "CLASSES" | "POSTS" | "RESOURCES", sectionName: string): Thing => ({
    "@type": "BreadcrumbList",
    "@id": `${canonical}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("seo.home"), item: ctx.url("/") },
      { "@type": "ListItem", position: 2, name: sectionName, item: `${ctx.url("/")}#${SECTION_ANCHOR[sectionKey]}` },
      { "@type": "ListItem", position: 3, name: pageTitleShort(ctx, page) },
    ],
  });

  const webPage = compact({
    "@type": "WebPage",
    "@id": pageId,
    url: canonical,
    name: pageTitle(ctx, page),
    description: pageDescription(ctx, page),
    inLanguage: ctx.locale,
    isPartOf: { "@id": ids.website },
    about: page.kind === "home" ? { "@id": ids.org } : null,
    primaryImageOfPage: { "@type": "ImageObject", url: shareImage },
    breadcrumb: page.kind === "home" ? null : { "@id": `${canonical}#breadcrumb` },
  });

  const graph: Thing[] = [teacher, organization, website, webPage];
  const shown = new Set(ctx.sections);

  switch (page.kind) {
    case "home": {
      if (shown.has("CLASSES") && ctx.classes.length >= 3) {
        graph.push({
          "@type": "ItemList",
          "@id": `${canonical}#classes`,
          itemListElement: ctx.classes.map((c, i) => ({ "@type": "ListItem", position: i + 1, item: course(c) })),
        });
      }
      if (shown.has("CLASSES")) graph.push(...ctx.classes.map(firstClassEvent).filter((e): e is Thing => e !== null));
      const videos = [
        ...(shown.has("ABOUT") && data.profile.introVideoId ? [{ youtubeId: data.profile.introVideoId, title: t("about.introVideo", { name: ctx.teacherName }), description: "" }] : []),
        ...(shown.has("VIDEOS") ? data.videos.map((v) => ({ youtubeId: v.youtubeId, title: plain(pick(v.title)), description: plain(pick(v.description)) })) : []),
      ];
      for (const v of videos) {
        graph.push(
          compact({
            "@type": "VideoObject",
            name: v.title,
            description: v.description || v.title,
            thumbnailUrl: [`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`],
            embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtubeId}`,
            url: `https://www.youtube.com/watch?v=${v.youtubeId}`,
            publisher: { "@id": ids.org },
          }),
        );
      }
      if (shown.has("FAQ") && data.faqs.length) {
        graph.push({
          "@type": "FAQPage",
          "@id": `${canonical}#faq`,
          mainEntity: data.faqs.map((f) => ({ "@type": "Question", name: plain(pick(f.question)), acceptedAnswer: { "@type": "Answer", text: plain(pick(f.answer)) } })),
        });
      }
      break;
    }
    case "class": {
      graph.push(course(page.cls), breadcrumb("CLASSES", t("nav.classes")));
      const event = firstClassEvent(page.cls);
      if (event) graph.push(event);
      break;
    }
    case "post": {
      const post = page.post;
      const body = post.body?.[ctx.locale] ?? post.body?.[s.defaultLocale];
      graph.push(
        compact({
          "@type": "Article",
          "@id": `${canonical}#article`,
          headline: clip(pick(post.title), 110),
          description: pageDescription(ctx, page),
          articleBody: body ? clip(docText(body), 5000) : null,
          datePublished: post.publishedAt,
          dateModified: post.publishedAt,
          author: { "@id": ids.teacher },
          publisher: { "@id": ids.org },
          image: [post.cover ? abs(post.cover.src) : null, shareImage].filter(Boolean),
          inLanguage: ctx.locale,
          mainEntityOfPage: { "@id": pageId },
        }),
        breadcrumb("POSTS", t("nav.posts")),
      );
      break;
    }
    case "resource":
      graph.push(breadcrumb("RESOURCES", t("nav.resources")));
      break;
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

/** The page's own name, for the last breadcrumb (no " | Teacher" suffix). */
function pageTitleShort(ctx: SeoContext, page: SitePage): string {
  const { pick } = ctx;
  switch (page.kind) {
    case "home":
      return ctx.teacherName;
    case "class":
      return tidy(`${plain(pick(page.cls.subject))} ${plain(pick(page.cls.gradeOrBatch))}`);
    case "post":
      return plain(pick(page.post.title));
    case "resource":
      return plain(pick(page.resource.title));
  }
}
