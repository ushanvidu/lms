import { prisma } from "@/lib/db/client";
import { pruneRateLimits } from "@/lib/db/rate-limit";

/**
 * Housekeeping queries for the maintenance job (app/api/cron/maintenance). Cross-site by nature,
 * so they live next to the raw client. Each one is idempotent: running twice changes nothing.
 */

/** Page view counts older than this are deleted (about 13 months, D58). */
export const PAGE_VIEW_RETENTION_DAYS = 400;

export async function pruneExpired(now = new Date()) {
  const day = 86_400_000;
  const [rateLimits, nonces, verifications, sessions, pageViews] = await Promise.all([
    pruneRateLimits(),
    prisma.webhookEvent.deleteMany({ where: { receivedAt: { lt: new Date(now.getTime() - day) } } }),
    prisma.verification.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.$executeRaw`DELETE FROM "PageViewDaily" WHERE "day" < (now() AT TIME ZONE 'Asia/Colombo')::date - ${PAGE_VIEW_RETENTION_DAYS}::int`,
  ]);
  return { rateLimits, nonces: nonces.count, verifications: verifications.count, sessions: sessions.count, pageViews };
}

/** Sites with a scheduled post whose time came in (from, to]: their posts cache must refresh. */
export async function sitesWithPostsDue(from: Date, to: Date): Promise<string[]> {
  const rows = await prisma.post.findMany({
    where: { status: "SCHEDULED", publishedAt: { gt: from, lte: to } },
    select: { siteId: true },
    distinct: ["siteId"],
  });
  return rows.map((r) => r.siteId);
}

/** Custom domains still waiting for DNS, oldest check first (re-checked automatically). */
export async function pendingDomainSites(limit: number): Promise<string[]> {
  const rows = await prisma.site.findMany({
    where: { domainStatus: "PENDING", customDomain: { not: null } },
    orderBy: { updatedAt: "asc" },
    take: limit,
    select: { id: true },
  });
  return rows.map((r) => r.id);
}
