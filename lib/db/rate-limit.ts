import { prisma } from "@/lib/db/client";

/**
 * Fixed-window rate limit in Postgres (RateLimit table): one atomic upsert per hit, so it works
 * across serverless instances without Redis. Used by the public forms, dashboard actions, uploads
 * and (through customStorage) Better Auth. Rows older than a day are deleted by the maintenance
 * job (app/api/cron/maintenance); the longest window we use is an hour.
 */
export async function consumeRateLimitDetailed(key: string, limit: number, windowSeconds: number): Promise<{ allowed: boolean; retryAfter: number | null }> {
  const rows = await prisma.$queryRaw<{ count: number; retryAfter: number }[]>`
    INSERT INTO "RateLimit" ("key", "windowStart", "count")
    VALUES (${key}, now(), 1)
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" < now() - make_interval(secs => ${windowSeconds}) THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < now() - make_interval(secs => ${windowSeconds}) THEN now() ELSE "RateLimit"."windowStart" END
    RETURNING "count", GREATEST(0, CEIL(EXTRACT(EPOCH FROM ("windowStart" + make_interval(secs => ${windowSeconds}) - now()))))::int AS "retryAfter"`;
  const row = rows[0];
  if (!row) return { allowed: false, retryAfter: windowSeconds };
  const allowed = row.count <= limit;
  return { allowed, retryAfter: allowed ? null : Math.max(1, row.retryAfter) };
}

/** Returns true when the hit is allowed. */
export async function consumeRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  return (await consumeRateLimitDetailed(key, limit, windowSeconds)).allowed;
}

/** Maintenance: forget windows that ended long ago. */
export async function pruneRateLimits(olderThanSeconds = 86_400): Promise<number> {
  return prisma.$executeRaw`DELETE FROM "RateLimit" WHERE "windowStart" < now() - make_interval(secs => ${olderThanSeconds})`;
}
