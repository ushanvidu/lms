import { prisma } from "@/lib/db/client";
import type { Prisma } from "@/lib/generated/prisma/client";

/**
 * Reads and writes behind the publish model (D7). Everything here is keyed by siteId (or, for
 * the public lookup, by the site's unique slug). Callers: lib/content/publish.ts and
 * lib/content/queries.ts. Phase 4 moves the per-site queries onto forSite(siteId).
 */

const assetSelect = { key: true, width: true, height: true, alt: true, blurDataUrl: true } as const;

/** Everything a snapshot is built from: the live (draft) rows of one site. */
export async function loadSiteDraft(siteId: string) {
  return prisma.site.findUnique({
    where: { id: siteId },
    select: {
      id: true,
      slug: true,
      plan: true,
      isDemo: true,
      settings: true,
      profile: true,
      venues: { orderBy: { sortOrder: "asc" } },
      classes: { where: { status: { in: ["OPEN", "FULL"] } }, orderBy: { sortOrder: "asc" } },
      results: { orderBy: [{ sortOrder: "asc" }, { year: "desc" }] },
      testimonials: { where: { consentGiven: true }, orderBy: { sortOrder: "asc" } },
      resources: { orderBy: { sortOrder: "asc" } },
      videos: { orderBy: { sortOrder: "asc" } },
      gallery: { orderBy: { sortOrder: "asc" } },
      faqs: { orderBy: { sortOrder: "asc" } },
    },
  });
}
export type SiteDraft = NonNullable<Awaited<ReturnType<typeof loadSiteDraft>>>;

/** Assets of one site by id (portrait, result photos, gallery). Other sites' ids return nothing. */
export async function loadAssets(siteId: string, ids: readonly string[]) {
  if (ids.length === 0) return [];
  return prisma.asset.findMany({ where: { siteId, id: { in: [...ids] } }, select: { id: true, ...assetSelect } });
}
export type AssetRow = Awaited<ReturnType<typeof loadAssets>>[number];

/** Store a new snapshot version and make it the published one, atomically. */
export async function saveSnapshot(siteId: string, data: Prisma.InputJsonValue, createdById: string | null) {
  return prisma.$transaction(async (tx) => {
    const last = await tx.siteSnapshot.findFirst({ where: { siteId }, orderBy: { version: "desc" }, select: { version: true } });
    const snapshot = await tx.siteSnapshot.create({
      data: { siteId, version: (last?.version ?? 0) + 1, data, createdById },
      select: { id: true, version: true },
    });
    await tx.site.update({ where: { id: siteId }, data: { publishedSnapshotId: snapshot.id } });
    return snapshot;
  });
}

/** Public lookup: an ACTIVE site and its published snapshot data. */
export async function findPublishedSiteBySlug(slug: string) {
  return prisma.site.findUnique({
    where: { slug },
    select: { id: true, slug: true, status: true, publishedSnapshot: { select: { data: true, version: true } } },
  });
}

/** Published sites, newest first: sample params for build-time prerendering. */
export async function listPublishedSiteSlugs(limit: number) {
  const rows = await prisma.site.findMany({
    where: { status: "ACTIVE", publishedSnapshotId: { not: null } },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: { slug: true },
  });
  return rows.map((r) => r.slug);
}

export async function findLiveClassState(siteId: string) {
  return prisma.class.findMany({ where: { siteId }, select: { id: true, seatsLeft: true, status: true } });
}

const postSelect = {
  id: true,
  slug: true,
  kind: true,
  title: true,
  excerpt: true,
  publishedAt: true,
  coverAssetId: true,
} as const;

/** Posts that are live now: PUBLISHED, or SCHEDULED with a publish time that has passed. */
function livePostWhere(siteId: string, now: Date): Prisma.PostWhereInput {
  return { siteId, status: { in: ["PUBLISHED", "SCHEDULED"] }, publishedAt: { lte: now } };
}

export async function findLivePosts(siteId: string, now: Date, take: number) {
  return prisma.post.findMany({ where: livePostWhere(siteId, now), orderBy: { publishedAt: "desc" }, take, select: postSelect });
}

export async function findLivePost(siteId: string, slug: string, now: Date) {
  return prisma.post.findFirst({ where: { ...livePostWhere(siteId, now), slug }, select: { ...postSelect, body: true } });
}

export async function listLivePostSlugs(siteId: string, now: Date, take: number) {
  const rows = await prisma.post.findMany({ where: livePostWhere(siteId, now), orderBy: { publishedAt: "desc" }, take, select: { slug: true } });
  return rows.map((r) => r.slug);
}
