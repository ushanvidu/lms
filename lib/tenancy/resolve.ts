import { findDetailSlugs, findSiteHostByDomains, findSiteHostBySlug } from "@/lib/db/platform";
import type { DetailKind } from "@/lib/tenancy/host";
import { alternateDomain } from "@/lib/domains/names";
import { hostCacheTtl, type SiteHostRecord } from "@/lib/tenancy/route";
import { TtlCache } from "@/lib/tenancy/ttl-cache";

/**
 * Host -> site lookups for proxy.ts, behind an in-process LRU (docs/architecture.md §5).
 *
 * Each server instance keeps its own copy for HIT_TTL_MS, so a suspension or domain change
 * reaches the proxy within that window. Page content itself is invalidated at once by tag; this
 * cache only decides rewrite / redirect / unavailable. Misses (unknown hosts, often bots) are
 * cached for a shorter time, and sites that aren't served yet (draft, never published) for only
 * a few seconds: the proxy may run apart from the Server Actions (its own bundle, or its own
 * function on Vercel), so forgetSiteHost() after a first Publish can't be relied on to reach it.
 * (Found by the phase-8 e2e test: a site opened just before its first publish stayed 404 for 30 s.)
 * Upgrade path when traffic grows: Vercel Runtime Cache shared across instances.
 */

/** One cache per process, shared by the proxy and the app bundles when they run in the same process. */
const shared = globalThis as typeof globalThis & { __tutorsitesHostCache?: TtlCache<string, SiteHostRecord | null> };
const cache = (shared.__tutorsitesHostCache ??= new TtlCache<string, SiteHostRecord | null>(2_000));

type Row = Awaited<ReturnType<typeof findSiteHostBySlug>>;

function toRecord(row: Row): SiteHostRecord | null {
  if (!row) return null;
  return {
    slug: row.slug,
    status: row.status,
    published: row.publishedSnapshotId !== null,
    customDomain: row.customDomain,
    domainStatus: row.domainStatus,
  };
}

async function cached(key: string, load: () => Promise<Row>): Promise<SiteHostRecord | null> {
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const record = toRecord(await load());
  cache.set(key, record, hostCacheTtl(record));
  return record;
}

export function resolveSiteBySlug(slug: string): Promise<SiteHostRecord | null> {
  return cached(`slug:${slug}`, () => findSiteHostBySlug(slug));
}

/** The site for a custom-domain host. Also matches its www/apex twin, which then redirects. */
export function resolveSiteByDomain(domain: string): Promise<SiteHostRecord | null> {
  const twin = alternateDomain(domain);
  return cached(`domain:${domain}`, () => findSiteHostByDomains(twin ? [domain, twin] : [domain]));
}

// ------------------------------------------------------------------ detail-page slugs

type SlugIndex = { classes: Set<string>; resources: Set<string>; posts: Map<string, number>; loadedAt: number } | null;

const SLUG_INDEX_TTL_MS = 30_000;
const MISS_INDEX_TTL_MS = 10_000;
const slugIndexes = new TtlCache<string, SlugIndex>(2_000);
/** A slug the cached index doesn't know is re-checked against the database at most this often. */
const RECHECK_MS = 5_000;

async function loadSlugIndex(siteSlug: string): Promise<SlugIndex> {
  const found = await findDetailSlugs(siteSlug);
  const index: SlugIndex = found && {
    classes: new Set(found.classes),
    resources: new Set(found.resources),
    posts: new Map(found.posts.map((p) => [p.slug, p.publishedAt.getTime()])),
    loadedAt: Date.now(),
  };
  slugIndexes.set(siteSlug, index, index ? SLUG_INDEX_TTL_MS : MISS_INDEX_TTL_MS);
  return index;
}

function indexHas(index: SlugIndex, kind: DetailKind, slug: string): boolean {
  if (!index) return false;
  if (kind === "posts") {
    const at = index.posts.get(slug);
    return at !== undefined && at <= Date.now();
  }
  return index[kind].has(slug);
}

/**
 * Whether a detail page exists, so proxy.ts can send a real 404 for unknown slugs (a page that
 * calls notFound() after its shell has streamed can only answer 200 + noindex). A slug missing
 * from the cached index is re-checked once (a post published seconds ago), at most every
 * RECHECK_MS per site, so bad URLs can't hammer the database.
 */
export async function hasDetailSlug(siteSlug: string, kind: DetailKind, slug: string): Promise<boolean> {
  const cachedIndex = slugIndexes.get(siteSlug);
  const index = cachedIndex === undefined ? await loadSlugIndex(siteSlug) : cachedIndex;
  if (indexHas(index, kind, slug)) return true;
  if (cachedIndex !== undefined && (!index || Date.now() - index.loadedAt > RECHECK_MS)) {
    return indexHas(await loadSlugIndex(siteSlug), kind, slug);
  }
  return false;
}

/** Drop cached entries in this instance (dashboard actions; other instances wait for the TTL). */
export function forgetSiteHost(site: { slug: string; customDomain?: string | null }): void {
  cache.delete(`slug:${site.slug}`);
  slugIndexes.delete(site.slug);
  if (site.customDomain) {
    cache.delete(`domain:${site.customDomain}`);
    const twin = alternateDomain(site.customDomain);
    if (twin) cache.delete(`domain:${twin}`);
  }
}
