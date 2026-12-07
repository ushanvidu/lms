import type { SiteContext } from "@/lib/content/site-context";
import type { PublishedPost } from "@/lib/content/snapshot";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import type { ColorTokens } from "@/lib/theme/tokens";
import { siteTopic } from "@/lib/seo/metadata";
import { siteNap } from "@/lib/seo/nap";
import { plain, tidy } from "@/lib/seo/text";

/**
 * What a share image shows, in the site's theme and the page's language. Pure (unit-tested);
 * lib/og/render.ts draws it. Kept small and serialisable: it is the cache key of the image.
 */
export type OgCard = {
  kind: "site" | "post";
  lang: Locale;
  colors: Pick<ColorTokens, "surfaceAlt" | "text" | "muted" | "primary" | "onPrimary" | "accent" | "inverse" | "onInverse" | "mutedInverse">;
  /** Classic serif font pair -> serif headings; every other pair -> sans. */
  serif: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  footerLeft: string;
  footerRight: string;
  /** Shown when there is no photo: the teacher's initials. */
  monogram: string;
  /** Portrait (site card) or cover (post card): a public URL or a /media/... path. */
  image: string | null;
};

type CardContext = Pick<SiteContext, "data" | "locale" | "t" | "pick" | "teacherName" | "theme" | "origin" | "classes">;

/** A Sinhala or Tamil virama (al-lakuna / pulli), optionally followed by a zero-width (non-)joiner. */
const ENDS_IN_VIRAMA = /[\u0DCA\u0BCD][\u200C\u200D]?$/u;

/**
 * The first letter of a word as a reader sees it. Grapheme clusters, plus conjuncts: ICU splits
 * "ශ්‍රී" after the virama, so a cluster ending in one takes the next cluster too.
 */
function firstLetter(word: string): string {
  const clusters = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(word)].map((s) => s.segment);
  let letter = clusters[0] ?? "";
  for (let i = 1; i < clusters.length && ENDS_IN_VIRAMA.test(letter); i++) letter += clusters[i];
  return letter;
}

/** Initials of the first two words ("Kavindu Jayasinghe" -> "KJ", "දිලානි සේනානායක" -> "දිසේ"). */
export function monogram(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(firstLetter).join("").toUpperCase();
}

function base(ctx: CardContext): Pick<OgCard, "lang" | "colors" | "serif" | "monogram" | "footerRight"> {
  const c = ctx.theme.colors;
  return {
    lang: ctx.locale,
    colors: {
      surfaceAlt: c.surfaceAlt,
      text: c.text,
      muted: c.muted,
      primary: c.primary,
      onPrimary: c.onPrimary,
      accent: c.accent,
      inverse: c.inverse,
      onInverse: c.onInverse,
      mutedInverse: c.mutedInverse,
    },
    serif: ctx.theme.fontPair.id === "classic",
    monogram: monogram(ctx.teacherName),
    footerRight: siteNap(ctx).phone ?? "",
  };
}

const host = (origin: string) => origin.replace(/^https?:\/\//, "");

export function siteCard(ctx: CardContext): OgCard {
  const topic = siteTopic(ctx);
  const p = ctx.data.profile;
  return {
    ...base(ctx),
    kind: "site",
    eyebrow: tidy([topic.subject, topic.level].filter(Boolean).join(" · ")),
    title: ctx.teacherName,
    subtitle: plain(ctx.pick(p.headline)) || p.qualifications.map((q) => plain(ctx.pick(q))).join(" · "),
    footerLeft: [topic.town, host(ctx.origin)].filter(Boolean).join("  ·  "),
    image: p.portrait?.src ?? null,
  };
}

export function postCard(ctx: CardContext, post: PublishedPost): OgCard {
  return {
    ...base(ctx),
    kind: "post",
    eyebrow: `${ctx.t(`post.kind.${post.kind}`)} · ${formatDate(post.publishedAt, ctx.locale)}`,
    title: plain(ctx.pick(post.title)),
    subtitle: ctx.teacherName,
    footerLeft: host(ctx.origin),
    image: post.cover?.src ?? null,
  };
}
