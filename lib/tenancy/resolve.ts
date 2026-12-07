import { findSiteHostByDomains, findSiteHostBySlug } from "@/lib/db/platform";
import { alternateDomain } from "@/lib/domains/names";
import type { SiteHostRecord } from "@/lib/tenancy/route";
import { TtlCache } from "@/lib/tenancy/ttl-cache";

/**
 * Host -> site lookups for proxy.ts, behind an in-process LRU (docs/architecture.md §5).
 *
 * Each server instance keeps its own copy for HIT_TTL_MS, so a publish, suspension or domain
 * change reaches the proxy within that window. Page content itself is invalidated at once by
 * tag; this cache only decides rewrite / redirect / unavailable. Misses (unknown hosts, often
 * bots) are cached for a shorter time so a new site appears quickly.
 * Upgrade path when traffic grows: Vercel Runtime Cache shared across instances.
 */

const HIT_TTL_MS = 30_000;
const MISS_TTL_MS = 10_000;
const cache = new TtlCache<string, SiteHostRecord | null>(2_000);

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
  cache.set(key, record, record ? HIT_TTL_MS : MISS_TTL_MS);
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

/** Drop cached entries in this instance (dashboard actions; other instances wait for the TTL). */
export function forgetSiteHost(site: { slug: string; customDomain?: string | null }): void {
  cache.delete(`slug:${site.slug}`);
  if (site.customDomain) {
    cache.delete(`domain:${site.customDomain}`);
    const twin = alternateDomain(site.customDomain);
    if (twin) cache.delete(`domain:${twin}`);
  }
}
