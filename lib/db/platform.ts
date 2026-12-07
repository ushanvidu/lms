import { prisma } from "@/lib/db/client";
import type { DomainStatus, MemberRole } from "@/lib/generated/prisma/enums";

/**
 * Platform-level queries that are not scoped to one site: they look across a user's memberships,
 * resolve hosts and slugs, or change a site's platform fields (domain, status). Every function
 * here is reviewed for tenant safety; per-site content goes through forSite(siteId)
 * (lib/db/tenant.ts).
 */

export async function listSitesForUser(userId: string) {
  return prisma.membership.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      site: {
        select: {
          id: true,
          slug: true,
          status: true,
          plan: true,
          isDemo: true,
          customDomain: true,
          domainStatus: true,
          publishedSnapshot: { select: { version: true, createdAt: true } },
        },
      },
    },
  });
}

/** The user's role on a site, or null. */
export async function findMembershipRole(userId: string, siteId: string): Promise<MemberRole | null> {
  const m = await prisma.membership.findUnique({ where: { siteId_userId: { siteId, userId } }, select: { role: true } });
  return m?.role ?? null;
}

// ---------------------------------------------------------------- host resolution (proxy)

const hostSelect = { slug: true, status: true, publishedSnapshotId: true, customDomain: true, domainStatus: true } as const;

export async function findSiteHostBySlug(slug: string) {
  return prisma.site.findUnique({ where: { slug }, select: hostSelect });
}

/** A site whose custom domain is one of `domains` (the request host and its www/apex twin). */
export async function findSiteHostByDomains(domains: string[]) {
  const rows = await prisma.site.findMany({ where: { customDomain: { in: domains } }, select: hostSelect, take: 2 });
  // Prefer the exact host over its twin.
  return rows.find((r) => r.customDomain === domains[0]) ?? rows[0] ?? null;
}

// ---------------------------------------------------------------- public lookups by slug

/** Public lookup: a site and its published snapshot data. */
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

// ---------------------------------------------------------------- custom domains

export async function findSiteDomain(siteId: string) {
  return prisma.site.findUnique({
    where: { id: siteId },
    select: { id: true, slug: true, plan: true, customDomain: true, domainStatus: true, domainVerifiedAt: true, domainCheckedAt: true },
  });
}

/** Another site already using `domains` (a domain or its www/apex twin). */
export async function findDomainOwner(domains: string[], exceptSiteId: string) {
  return prisma.site.findFirst({ where: { customDomain: { in: domains }, id: { not: exceptSiteId } }, select: { id: true } });
}

export async function setSiteDomain(
  siteId: string,
  data: { customDomain: string | null; domainStatus: DomainStatus; domainVerifiedAt?: Date | null; domainCheckedAt?: Date | null },
) {
  return prisma.site.update({ where: { id: siteId }, data, select: { slug: true, customDomain: true, domainStatus: true } });
}
