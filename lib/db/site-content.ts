import { forSite, type Prisma } from "@/lib/db/tenant";

/**
 * Per-site reads and writes behind the publish model (D7). Every query goes through
 * forSite(siteId). Lookups by slug (before the site id is known) are in lib/db/platform.ts.
 * Callers: lib/content/publish.ts and lib/content/queries.ts.
 */

const assetSelect = { key: true, width: true, height: true, alt: true, blurDataUrl: true } as const;

/** Everything a snapshot is built from: the live (draft) rows of one site. */
export async function loadSiteDraft(siteId: string) {
  return forSite(siteId).site.findUnique({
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
  return forSite(siteId).asset.findMany({ where: { id: { in: [...ids] } }, select: { id: true, ...assetSelect } });
}
export type AssetRow = Awaited<ReturnType<typeof loadAssets>>[number];

/**
 * Store a new snapshot version and make it the published one, atomically. The first publish of a
 * DRAFT site makes it ACTIVE (reachable); a SUSPENDED site stays suspended.
 */
export async function saveSnapshot(siteId: string, data: Prisma.InputJsonValue, createdById: string | null) {
  return forSite(siteId).$transaction(async (tx) => {
    const [last, site] = await Promise.all([
      tx.siteSnapshot.findFirst({ orderBy: { version: "desc" }, select: { version: true } }),
      tx.site.findUnique({ where: { id: siteId }, select: { status: true } }),
    ]);
    const snapshot = await tx.siteSnapshot.create({
      data: { siteId, version: (last?.version ?? 0) + 1, data, createdById },
      select: { id: true, version: true },
    });
    await tx.site.update({ where: { id: siteId }, data: { publishedSnapshotId: snapshot.id, ...(site?.status === "DRAFT" ? { status: "ACTIVE" as const } : {}) } });
    return snapshot;
  });
}

export async function findLiveClassState(siteId: string) {
  return forSite(siteId).class.findMany({ select: { id: true, seatsLeft: true, status: true } });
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
function livePostWhere(now: Date): Prisma.PostWhereInput {
  return { status: { in: ["PUBLISHED", "SCHEDULED"] }, publishedAt: { lte: now } };
}

export async function findLivePosts(siteId: string, now: Date, take: number) {
  return forSite(siteId).post.findMany({ where: livePostWhere(now), orderBy: { publishedAt: "desc" }, take, select: postSelect });
}

export async function findLivePost(siteId: string, slug: string, now: Date) {
  return forSite(siteId).post.findFirst({ where: { ...livePostWhere(now), slug }, select: { ...postSelect, body: true } });
}

/** Dashboard preview: a post in any state (draft, scheduled for later). */
export async function findAnyPost(siteId: string, slug: string) {
  return forSite(siteId).post.findFirst({ where: { slug }, select: { ...postSelect, body: true } });
}

export async function listLivePostSlugs(siteId: string, now: Date, take: number) {
  const rows = await forSite(siteId).post.findMany({ where: livePostWhere(now), orderBy: { publishedAt: "desc" }, take, select: { slug: true } });
  return rows.map((r) => r.slug);
}

/** Audit trail entry for a dashboard or system action on one site. */
export async function writeAudit(
  siteId: string,
  entry: { actorId: string | null; impersonatorId?: string | null; action: string; entity: string; entityId?: string | null; diff?: Prisma.InputJsonValue },
) {
  await forSite(siteId).auditLog.create({
    data: {
      siteId,
      actorId: entry.actorId,
      impersonatorId: entry.impersonatorId ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      diff: entry.diff,
    },
  });
}
