import { loadAssets, loadSiteDraft, saveSnapshot, type AssetRow, type SiteDraft } from "@/lib/db/site-content";
import { publishablePreset } from "@/lib/plans";
import { DEFAULT_SECTION_ORDER } from "@/lib/content/sections";
import { SNAPSHOT_VERSION, type SnapshotData, type SnapshotImage } from "@/lib/content/snapshot";
import { assetUrl } from "@/lib/storage/url";
import { localizedSchema, scheduleSchema, socialLinksSchema, statsSchema, tokenOverridesSchema, type Localized } from "@/lib/validation/common";
import { copyOverridesSchema } from "@/lib/validation/copy";
import { z } from "zod";

const loc = (v: unknown): Localized | null => {
  const r = localizedSchema.safeParse(v);
  return r.success ? r.data : null;
};
const locList = (v: unknown): Localized[] => (Array.isArray(v) ? v.map(loc).filter((x): x is Localized => x !== null) : []);
const methodPoints = (v: unknown) =>
  (Array.isArray(v) ? v : []).flatMap((p: unknown) => {
    const r = z.object({ title: z.unknown(), body: z.unknown() }).safeParse(p);
    const title = r.success ? loc(r.data.title) : null;
    return r.success && title ? [{ title, body: loc(r.data.body) }] : [];
  });

function image(asset: AssetRow | undefined): SnapshotImage | null {
  if (!asset || !asset.width || !asset.height) return null; // dimensions are required to avoid layout shift
  return { src: assetUrl(asset.key), width: asset.width, height: asset.height, alt: loc(asset.alt), blurDataUrl: asset.blurDataUrl };
}

/** Pure: draft rows (+ their assets) -> snapshot data. Unit-tested without a database. */
export function buildSnapshotData(draft: SiteDraft, assets: AssetRow[], now: Date = new Date()): SnapshotData {
  const asset = (id: string | null | undefined) => (id ? assets.find((a) => a.id === id) : undefined);
  const s = draft.settings;
  const p = draft.profile;
  return {
    version: SNAPSHOT_VERSION,
    publishedAt: now.toISOString(),
    site: { id: draft.id, slug: draft.slug, plan: draft.plan, isDemo: draft.isDemo },
    settings: {
      // A Basic site can't publish a Pro theme (lib/plans.ts): it falls back to the plan's first theme.
      themePreset: publishablePreset(draft.plan, s?.themePreset ?? "SCHOLAR"),
      tokenOverrides: tokenOverridesSchema.safeParse(s?.tokenOverrides).data ?? {},
      copyOverrides: copyOverridesSchema.safeParse(s?.copyOverrides).data ?? {},
      fontPair: s?.fontPair ?? null,
      sectionOrder: s?.sectionOrder.length ? s.sectionOrder : DEFAULT_SECTION_ORDER,
      enabledSections: s?.enabledSections ?? DEFAULT_SECTION_ORDER,
      defaultLocale: s?.defaultLocale ?? "en",
      enabledLocales: s?.enabledLocales.length ? s.enabledLocales : [s?.defaultLocale ?? "en"],
      whatsapp: s?.whatsapp ?? null,
      phone: s?.phone ?? null,
      email: s?.email ?? null,
      socialLinks: socialLinksSchema.safeParse(s?.socialLinks).data ?? [],
      seoTitle: loc(s?.seoTitle),
      seoDescription: loc(s?.seoDescription),
      googleReviewUrl: s?.googleReviewUrl ?? null,
      googleBusinessUrl: s?.googleBusinessUrl ?? null,
      town: loc(s?.town),
      district: s?.district ?? null,
      subjects: locList(s?.subjects),
      levels: s?.levels ?? [],
    },
    profile: {
      name: loc(p?.name),
      headline: loc(p?.headline),
      bio: loc(p?.bio),
      qualifications: locList(p?.qualifications),
      methodPoints: methodPoints(p?.methodPoints),
      heroBadge: loc(p?.heroBadge),
      stats: (statsSchema.safeParse(p?.stats).data ?? []).map((x) => ({ ...x, label: loc(x.label) ?? { en: "" } })),
      introVideoId: p?.introVideoId ?? null,
      portrait: image(asset(p?.portraitAssetId)),
    },
    venues: draft.venues.flatMap((v) => {
      const name = loc(v.name);
      return name ? [{ id: v.id, name, address: loc(v.address), town: v.town, mapUrl: v.mapUrl }] : [];
    }),
    classes: draft.classes.flatMap((c) => {
      const subject = loc(c.subject);
      const gradeOrBatch = loc(c.gradeOrBatch);
      if (!subject || !gradeOrBatch) return [];
      return [
        {
          id: c.id,
          slug: c.slug,
          subject,
          gradeOrBatch,
          description: loc(c.description),
          syllabus: c.syllabus,
          medium: c.medium,
          type: c.type,
          mode: c.mode,
          venueId: c.venueId,
          schedule: scheduleSchema.safeParse(c.schedule).data ?? [],
          startDate: c.startDate?.toISOString() ?? null,
          feeLkr: c.feeLkr,
          lmsClassId: c.lmsClassId,
          enrollUrl: c.enrollUrl,
        },
      ];
    }),
    results: draft.results.map((r) => ({
      id: r.id,
      year: r.year,
      exam: loc(r.exam),
      studentName: r.studentName,
      school: r.school,
      rankType: r.rankType,
      rank: r.rank,
      grade: r.grade,
      zScore: r.zScore?.toFixed(4) ?? null,
      photo: r.consentGiven ? image(asset(r.photoAssetId)) : null,
      verified: r.verified,
    })),
    testimonials: draft.testimonials.flatMap((t) => {
      const quote = loc(t.quote);
      return quote ? [{ id: t.id, name: t.name, batch: t.batch, result: t.result, quote }] : [];
    }),
    resources: draft.resources.flatMap((r) => {
      const title = loc(r.title);
      if (!title) return [];
      const href = r.gated ? null : (r.url ?? (asset(r.assetId) ? assetUrl(asset(r.assetId)!.key) : null));
      return [{ id: r.id, slug: r.slug, title, description: loc(r.description), type: r.type, href, size: r.size, gated: r.gated }];
    }),
    videos: draft.videos.flatMap((v) => {
      const title = loc(v.title);
      return title && /^[\w-]{11}$/.test(v.youtubeId) ? [{ id: v.id, youtubeId: v.youtubeId, title, description: loc(v.description) }] : [];
    }),
    gallery: draft.gallery.flatMap((g) => {
      const img = image(asset(g.assetId));
      return img ? [{ id: g.id, image: img, caption: loc(g.caption) }] : [];
    }),
    faqs: draft.faqs.flatMap((f) => {
      const question = loc(f.question);
      const answer = loc(f.answer);
      return question && answer ? [{ id: f.id, question, answer }] : [];
    }),
  };
}

/**
 * Publish: freeze the site's current rows into a new SiteSnapshot and point the site at it.
 * The caller invalidates the public cache: updateTag(`site:${siteId}`) in a Server Action
 * (dashboard, phase 6), revalidateTag(..., 'max') in Route Handlers.
 */
/** The site's current (draft) rows as snapshot data: what Publish would freeze, and what Preview shows. */
export async function buildDraftData(siteId: string): Promise<{ data: SnapshotData; slug: string } | null> {
  const draft = await loadSiteDraft(siteId);
  if (!draft) return null;
  const assetIds = [
    draft.profile?.portraitAssetId,
    ...draft.results.filter((r) => r.consentGiven).map((r) => r.photoAssetId),
    ...draft.resources.map((r) => r.assetId),
    ...draft.gallery.map((g) => g.assetId),
  ].filter((id): id is string => Boolean(id));
  const assets = await loadAssets(siteId, assetIds);
  return { data: buildSnapshotData(draft, assets), slug: draft.slug };
}

export async function publishSite(siteId: string, publishedById: string | null = null) {
  const draft = await buildDraftData(siteId);
  if (!draft) throw new Error(`Site ${siteId} not found`);
  const snapshot = await saveSnapshot(siteId, draft.data, publishedById);
  return { ...snapshot, slug: draft.slug };
}
