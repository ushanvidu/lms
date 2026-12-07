import { prisma } from "@/lib/db/client";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { DomainStatus, MemberRole, SitePlan, SiteStatus } from "@/lib/generated/prisma/enums";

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

/** Any site by slug, whatever its status (dashboard preview, after the preview cookie is checked). */
export async function findSiteBySlug(slug: string) {
  return prisma.site.findUnique({ where: { slug }, select: { id: true, slug: true, customDomain: true, domainStatus: true } });
}

/** Public lookup: a site and its published snapshot data. */
export async function findPublishedSiteBySlug(slug: string) {
  return prisma.site.findUnique({
    where: { slug },
    select: { id: true, slug: true, status: true, customDomain: true, domainStatus: true, publishedSnapshot: { select: { data: true, version: true } } },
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

/**
 * Detail-page slugs of a published site, for proxy.ts to answer unknown ones with a real 404
 * before the page starts streaming (docs: loading.md "Status codes"). Classes and resources come
 * from the published snapshot (what the pages render); posts are live rows with their publish
 * time, so scheduled posts appear on time.
 */
export async function findDetailSlugs(siteSlug: string): Promise<{ classes: string[]; resources: string[]; posts: { slug: string; publishedAt: Date }[] } | null> {
  const [snapshot] = await prisma.$queryRaw<{ id: string; classes: string[] | null; resources: string[] | null }[]>`
    SELECT s."id",
           jsonb_path_query_array(ss."data", '$.classes[*].slug') AS "classes",
           jsonb_path_query_array(ss."data", '$.resources[*].slug') AS "resources"
    FROM "Site" s JOIN "SiteSnapshot" ss ON ss."id" = s."publishedSnapshotId"
    WHERE s."slug" = ${siteSlug}`;
  if (!snapshot) return null;
  const posts = await prisma.post.findMany({
    where: { siteId: snapshot.id, status: { in: ["PUBLISHED", "SCHEDULED"] }, publishedAt: { not: null } },
    select: { slug: true, publishedAt: true },
  });
  return {
    classes: snapshot.classes ?? [],
    resources: snapshot.resources ?? [],
    posts: posts.flatMap((p) => (p.publishedAt ? [{ slug: p.slug, publishedAt: p.publishedAt }] : [])),
  };
}

// ---------------------------------------------------------------- onboarding

export async function isSlugTaken(slug: string): Promise<boolean> {
  return (await prisma.site.count({ where: { slug } })) > 0;
}

export type NewSiteInput = {
  slug: string;
  ownerId: string;
  settings: Omit<Prisma.SiteSettingsUncheckedCreateInput, "siteId">;
  profile: Omit<Prisma.TeacherProfileUncheckedCreateInput, "siteId">;
};

/**
 * Onboarding: a new DRAFT site with its owner, settings and profile, in one transaction. Creating a
 * site is platform work (forSite refuses Site.create). A taken slug fails on the unique index.
 */
export async function createSiteWithOwner(input: NewSiteInput) {
  return prisma.$transaction(async (tx) => {
    const site = await tx.site.create({ data: { slug: input.slug }, select: { id: true, slug: true } });
    await tx.membership.create({ data: { siteId: site.id, userId: input.ownerId, role: "OWNER" } });
    await tx.siteSettings.create({ data: { ...input.settings, siteId: site.id } });
    await tx.teacherProfile.create({ data: { ...input.profile, siteId: site.id } });
    await tx.auditLog.create({ data: { siteId: site.id, actorId: input.ownerId, action: "site.create", entity: "Site", entityId: site.id } });
    return site;
  });
}

// ---------------------------------------------------------------- super-admin

const ADMIN_PAGE = 50;

/** Every site for the super-admin console, newest first, searchable by slug, domain, owner name or email. */
export async function adminListSites(query: string, page = 0) {
  const q = query.trim();
  const where: Prisma.SiteWhereInput = q
    ? {
        OR: [
          { slug: { contains: q, mode: "insensitive" } },
          { customDomain: { contains: q, mode: "insensitive" } },
          { memberships: { some: { user: { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } } } },
        ],
      }
    : {};
  const [total, sites] = await prisma.$transaction([
    prisma.site.count({ where }),
    prisma.site.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: page * ADMIN_PAGE,
      take: ADMIN_PAGE,
      select: {
        id: true,
        slug: true,
        status: true,
        plan: true,
        isDemo: true,
        customDomain: true,
        domainStatus: true,
        createdAt: true,
        publishedSnapshot: { select: { version: true, createdAt: true } },
        memberships: { where: { role: "OWNER" }, take: 1, select: { user: { select: { id: true, name: true, email: true, role: true } } } },
      },
    }),
  ]);
  return { total, pageSize: ADMIN_PAGE, sites };
}

export async function adminUpdateSite(siteId: string, data: { status?: SiteStatus; plan?: SitePlan }) {
  return prisma.site.update({ where: { id: siteId }, data, select: { id: true, slug: true, customDomain: true, status: true, plan: true } });
}
