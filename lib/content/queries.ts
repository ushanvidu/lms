import { cacheLife, cacheTag } from "next/cache";
import { findAnyPost, findLiveClassState, findLivePost, findLivePosts, listLivePostSlugs, loadAssets } from "@/lib/db/site-content";
import { findPublishedSiteBySlug, findSiteBySlug, listPublishedSiteSlugs } from "@/lib/db/platform";
import { buildDraftData } from "@/lib/content/publish";
import { isSnapshotData, type LiveClassState, type PublishedPost, type PublishedPostWithBody, type SnapshotData, type SnapshotImage } from "@/lib/content/snapshot";
import { assetUrl } from "@/lib/storage/url";
import { localizedSchema, type Localized } from "@/lib/validation/common";
import type { TiptapDoc } from "@/lib/rich-text/doc";
import { LOCALES, type Locale } from "@/lib/i18n/locales";
import { parseSiteParam } from "@/lib/tenancy/host";
import type { DomainStatus, SitePlan } from "@/lib/generated/prisma/enums";

/**
 * Cached reads for public sites (docs/architecture.md §5). Tags:
 *   site:{id}         the published snapshot; Publish calls updateTag(`site:${id}`)
 *   site-slug:{slug}  lookups by slug, including misses (a new site, a renamed slug)
 *   site:{id}:seats   live seat counts; the LMS webhook revalidates it (phase 7)
 *   site:{id}:posts   posts; publishing a post revalidates it, and the 10-minute lifetime makes
 *                     scheduled posts appear without anyone pressing a button
 */

export const siteTag = (siteId: string) => `site:${siteId}`;
export const siteSlugTag = (slug: string) => `site-slug:${slug}`;
export const seatsTag = (siteId: string) => `site:${siteId}:seats`;
export const postsTag = (siteId: string) => `site:${siteId}:posts`;

/**
 * customDomain/domainStatus come from the Site row, not the snapshot, so the canonical address
 * changes as soon as a domain is verified (domain actions call updateTag(`site:${id}`)). So does
 * `plan`, for features that follow the plan at once (the resource gate); the footer credit and the
 * theme use the plan in the snapshot (`data.site.plan`) and change at the next publish.
 */
export type PublishedSite = {
  id: string;
  slug: string;
  data: SnapshotData;
  /** Snapshot version, for cache-busting URLs such as the share image. */
  version: number;
  customDomain: string | null;
  domainStatus: DomainStatus;
  plan: SitePlan;
};

/** The published snapshot of an ACTIVE site, or null (unknown, unpublished, draft or suspended). */
export async function getPublishedSite(slug: string): Promise<PublishedSite | null> {
  "use cache";
  cacheLife("max");
  cacheTag(siteSlugTag(slug));
  // The build-time placeholder is never a valid slug: answer without a database.
  if (slug === PLACEHOLDER_PARAM) return null;
  const row = await findPublishedSiteBySlug(slug);
  if (!row) return null;
  cacheTag(siteTag(row.id));
  // SUSPENDED sites never reach the pages: proxy.ts answers with the "site unavailable" 503.
  if (row.status !== "ACTIVE" || !row.publishedSnapshot) return null;
  const data = row.publishedSnapshot.data;
  if (!isSnapshotData(data)) {
    console.error(`[sites] snapshot of ${slug} has an unknown version; republish the site`);
    return null;
  }
  return { id: row.id, slug: row.slug, data, version: row.publishedSnapshot.version, customDomain: row.customDomain, domainStatus: row.domainStatus, plan: row.plan };
}

export async function getLiveClassState(siteId: string): Promise<LiveClassState[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(seatsTag(siteId), siteTag(siteId));
  return findLiveClassState(siteId);
}

const loc = (v: unknown): Localized | null => localizedSchema.safeParse(v).data ?? null;

async function covers(siteId: string, ids: (string | null)[]): Promise<Map<string, SnapshotImage>> {
  const assets = await loadAssets(siteId, ids.filter((id): id is string => Boolean(id)));
  return new Map(
    assets.flatMap((a) =>
      a.width && a.height ? [[a.id, { src: assetUrl(a.key), width: a.width, height: a.height, alt: loc(a.alt), blurDataUrl: a.blurDataUrl }] as const] : [],
    ),
  );
}

const POSTS_LIFE = { stale: 300, revalidate: 600, expire: 86_400 } as const;

export async function getLivePosts(siteId: string, take = 3): Promise<PublishedPost[]> {
  "use cache";
  cacheLife(POSTS_LIFE);
  cacheTag(postsTag(siteId), siteTag(siteId));
  const rows = await findLivePosts(siteId, new Date(), take);
  const images = await covers(siteId, rows.map((r) => r.coverAssetId));
  return rows.flatMap((r) => {
    const title = loc(r.title);
    if (!title || !r.publishedAt) return [];
    return [{ id: r.id, slug: r.slug, kind: r.kind, title, excerpt: loc(r.excerpt), publishedAt: r.publishedAt.toISOString(), cover: (r.coverAssetId && images.get(r.coverAssetId)) || null }];
  });
}

function bodyByLocale(body: unknown): Partial<Record<Locale, TiptapDoc>> {
  const out: Partial<Record<Locale, TiptapDoc>> = {};
  if (typeof body !== "object" || body === null) return out;
  for (const l of LOCALES) {
    const doc = (body as Record<string, unknown>)[l];
    if (typeof doc === "object" && doc !== null && (doc as { type?: unknown }).type === "doc" && Array.isArray((doc as { content?: unknown }).content)) {
      out[l] = doc as TiptapDoc; // node types are whitelisted at render (lib/rich-text/render.tsx)
    }
  }
  return out;
}

type PostRow = NonNullable<Awaited<ReturnType<typeof findAnyPost>>>;

async function withBody(siteId: string, r: PostRow | null, publishedAt: Date | null): Promise<PublishedPostWithBody | null> {
  const title = loc(r?.title);
  if (!r || !title || !publishedAt) return null;
  const images = await covers(siteId, [r.coverAssetId]);
  return {
    id: r.id,
    slug: r.slug,
    kind: r.kind,
    title,
    excerpt: loc(r.excerpt),
    publishedAt: publishedAt.toISOString(),
    cover: (r.coverAssetId && images.get(r.coverAssetId)) || null,
    body: bodyByLocale(r.body),
  };
}

export async function getLivePost(siteId: string, slug: string): Promise<PublishedPostWithBody | null> {
  "use cache";
  cacheLife(POSTS_LIFE);
  cacheTag(postsTag(siteId), siteTag(siteId));
  const r = await findLivePost(siteId, slug, new Date());
  return withBody(siteId, r, r?.publishedAt ?? null);
}

// ---------------------------------------------------------------- dashboard preview (draft mode)

/**
 * The site as it is being edited: the draft rows assembled into the same shape as a published
 * snapshot, for any status. Only called after lib/content/preview.ts has checked the preview
 * session; Draft Mode keeps it out of every cache.
 */
export async function getDraftSite(slug: string): Promise<PublishedSite | null> {
  const row = await findSiteBySlug(slug);
  if (!row) return null;
  const draft = await buildDraftData(row.id);
  if (!draft) return null;
  return { id: row.id, slug: row.slug, data: draft.data, version: 0, customDomain: row.customDomain, domainStatus: row.domainStatus, plan: row.plan };
}

/** Dashboard preview of a post in any state; a draft without a date shows today's. */
export async function getPreviewPost(siteId: string, slug: string): Promise<PublishedPostWithBody | null> {
  const r = await findAnyPost(siteId, slug);
  return withBody(siteId, r, r?.publishedAt ?? new Date());
}

/**
 * Sample params for build-time prerendering (Cache Components needs at least one). Builds without
 * a database (CI) fall back to a placeholder that renders the 404; real sites render on their
 * first request and are then served from cache.
 */
export const PLACEHOLDER_PARAM = "__placeholder__";

export async function sampleSiteSlugs(): Promise<string[]> {
  try {
    const slugs = await listPublishedSiteSlugs(20);
    return slugs.length ? slugs : [PLACEHOLDER_PARAM];
  } catch (error) {
    console.warn("[sites] no database at build time; prerendering a placeholder only", error instanceof Error ? error.message : error);
    return [PLACEHOLDER_PARAM];
  }
}

/**
 * The published site behind a build-time sample param, for nested generateStaticParams. Null for
 * the placeholder and when the database is unreachable, so builds without a database still pass.
 */
export async function sampleSite(siteParam: string): Promise<PublishedSite | null> {
  if (siteParam === PLACEHOLDER_PARAM) return null;
  try {
    return await getPublishedSite(parseSiteParam(siteParam).slug);
  } catch {
    return null;
  }
}

export async function samplePostSlugs(siteId: string | undefined): Promise<string[]> {
  if (!siteId) return [PLACEHOLDER_PARAM];
  try {
    const slugs = await listLivePostSlugs(siteId, new Date(), 10);
    return slugs.length ? slugs : [PLACEHOLDER_PARAM];
  } catch {
    return [PLACEHOLDER_PARAM];
  }
}
