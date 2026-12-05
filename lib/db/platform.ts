import { prisma } from "@/lib/db/client";

/**
 * Platform-level queries that are not scoped to one site (they look across a user's
 * memberships, or resolve hosts). Every function here is reviewed for tenant safety.
 */

export async function listSitesForUser(userId: string) {
  return prisma.membership.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      site: { select: { id: true, slug: true, status: true, plan: true, isDemo: true, customDomain: true } },
    },
  });
}
