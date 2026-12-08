import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { env } from "@/lib/env";

/**
 * The raw Prisma client. Only lib/db/** and lib/auth/** may import this file.
 * Tenant data goes through forSite(siteId) (lib/db/tenant.ts, phase 4).
 */

function createClient() {
  const adapter = new PrismaPg({ connectionString: env().DATABASE_URL_POOLED ?? env().DATABASE_URL });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Reuse one client across hot reloads in dev; fresh per process in production.
export const prisma = globalForPrisma.prisma ?? createClient();

if (env().NODE_ENV !== "production") globalForPrisma.prisma = prisma;
