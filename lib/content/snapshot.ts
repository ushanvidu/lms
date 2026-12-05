import type {
  ClassMode,
  ClassStatus,
  ClassType,
  Locale,
  Medium,
  PostKind,
  RankType,
  ResourceType,
  SectionKey,
  SitePlan,
  Syllabus,
  ThemePreset,
} from "@/lib/generated/prisma/enums";
import type { TiptapDoc } from "@/lib/rich-text/doc";
import type { CopyOverrides } from "@/lib/i18n/copy";
import type { Localized, ScheduleSlot, TokenOverrides } from "@/lib/validation/common";

/**
 * What a public site renders, frozen when the teacher presses Publish (decision D7).
 * Stored in SiteSnapshot.data. Built by lib/content/publish.ts, read by lib/content/queries.ts.
 *
 * Two things are NOT frozen and are read live (cached under their own tags):
 *   - class seats and status (LMS webhook)      -> LiveClassState, tag site:{id}:seats
 *   - posts, including scheduled ones            -> PublishedPost,  tag site:{id}:posts
 *
 * Bump SNAPSHOT_VERSION when the shape changes; old snapshots are then rebuilt on publish.
 */
export const SNAPSHOT_VERSION = 1;

export type SnapshotImage = { src: string; width: number; height: number; alt: Localized | null; blurDataUrl: string | null };

export type SnapshotClass = {
  id: string;
  slug: string;
  subject: Localized;
  gradeOrBatch: Localized;
  description: Localized | null;
  syllabus: Syllabus;
  medium: Medium;
  type: ClassType;
  mode: ClassMode;
  venueId: string | null;
  schedule: ScheduleSlot[];
  startDate: string | null; // ISO
  feeLkr: number | null;
  lmsClassId: string | null;
  enrollUrl: string | null;
};

export type SnapshotData = {
  version: typeof SNAPSHOT_VERSION;
  publishedAt: string;
  site: { id: string; slug: string; plan: SitePlan; isDemo: boolean };
  settings: {
    themePreset: ThemePreset;
    tokenOverrides: TokenOverrides; // validated at publish
    copyOverrides: CopyOverrides; // validated at publish
    fontPair: string | null;
    sectionOrder: SectionKey[];
    enabledSections: SectionKey[];
    defaultLocale: Locale;
    enabledLocales: Locale[];
    whatsapp: string | null;
    phone: string | null;
    email: string | null;
    socialLinks: { network: string; url: string }[];
    seoTitle: Localized | null;
    seoDescription: Localized | null;
    googleReviewUrl: string | null;
    googleBusinessUrl: string | null;
    town: Localized | null;
    district: string | null;
    subjects: Localized[];
    levels: string[];
  };
  profile: {
    name: Localized | null;
    headline: Localized | null;
    bio: Localized | null;
    qualifications: Localized[];
    methodPoints: { title: Localized; body: Localized | null }[];
    heroBadge: Localized | null;
    stats: { value: number; suffix?: string; label: Localized }[];
    introVideoId: string | null;
    portrait: SnapshotImage | null;
  };
  venues: { id: string; name: Localized; address: Localized | null; town: string; mapUrl: string | null }[];
  classes: SnapshotClass[];
  results: {
    id: string;
    year: number;
    exam: Localized | null;
    studentName: string;
    school: string | null;
    rankType: RankType | null;
    rank: number | null;
    grade: string | null;
    zScore: string | null;
    photo: SnapshotImage | null; // only when the student gave consent
    verified: boolean;
  }[];
  testimonials: { id: string; name: string; batch: string | null; result: string | null; quote: Localized }[];
  resources: {
    id: string;
    slug: string;
    title: Localized;
    description: Localized | null;
    type: ResourceType;
    href: string | null; // null when gated (phase 7 adds email capture)
    size: number | null;
    gated: boolean;
  }[];
  videos: { id: string; youtubeId: string; title: Localized; description: Localized | null }[];
  gallery: { id: string; image: SnapshotImage; caption: Localized | null }[];
  faqs: { id: string; question: Localized; answer: Localized }[];
};

/** Live class state, merged over the snapshot so seat counts don't wait for a publish. */
export type LiveClassState = { id: string; seatsLeft: number | null; status: ClassStatus };

export type PublishedPost = {
  id: string;
  slug: string;
  kind: PostKind;
  title: Localized;
  excerpt: Localized | null;
  publishedAt: string;
  cover: SnapshotImage | null;
};

export type PublishedPostWithBody = PublishedPost & { body: Partial<Record<Locale, TiptapDoc>> };

export function isSnapshotData(value: unknown): value is SnapshotData {
  return typeof value === "object" && value !== null && (value as { version?: unknown }).version === SNAPSHOT_VERSION;
}
