import { prisma } from "@/lib/db/client";
import { assertSiteId, scopeArgs } from "@/lib/db/tenant-scope";
import { Prisma as PrismaRuntime } from "@/lib/generated/prisma/client";

export { TenantScopeError } from "@/lib/db/tenant-scope";
/** Prisma input/filter types for code that builds forSite queries. */
export type { Prisma } from "@/lib/generated/prisma/client";
/** Writes SQL NULL into a nullable Json column (a plain `null` is not accepted there). */
export const DB_NULL = PrismaRuntime.DbNull;

/**
 * forSite(siteId): the only way app code reads or writes one site's data (decision D8,
 * docs/architecture.md §7).
 *
 * A Prisma query extension forces `siteId` into the filter of every read, update and delete, and
 * into the data of every create, on every tenant model; Site itself is scoped by id. Other
 * models (User, Session, RateLimit, ...) and raw SQL are not reachable through it. The scoping
 * rules are in lib/db/tenant-scope.ts; tests/db/tenant-isolation.test.ts proves against a real
 * database that one site's client can't read, change or delete another site's rows.
 *
 * The raw client is importable only inside lib/db and the auth adapter (eslint.config.mjs).
 */

function extend(siteId: string) {
  return prisma.$extends({
    name: `forSite`,
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          return query(scopeArgs(model, operation, args, siteId) as typeof args);
        },
      },
    },
  });
}

type Extended = ReturnType<typeof extend>;

/** Delegates reachable through forSite. Platform models and $queryRaw are deliberately absent. */
export type TenantDb = Pick<
  Extended,
  | "site"
  | "membership"
  | "siteSettings"
  | "teacherProfile"
  | "asset"
  | "class"
  | "venue"
  | "result"
  | "testimonial"
  | "resource"
  | "post"
  | "video"
  | "galleryImage"
  | "faq"
  | "lead"
  | "siteSnapshot"
  | "auditLog"
  | "pageViewDaily"
  | "$transaction"
>;

export function forSite(siteId: string): TenantDb {
  assertSiteId(siteId);
  return extend(siteId);
}
