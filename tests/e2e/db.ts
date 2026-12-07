import { existsSync } from "node:fs";
import pg from "pg";
import { E2E_EMAIL_DOMAIN, E2E_SLUG_PREFIX } from "./env";

/**
 * Direct SQL for test set-up only (content edits, domain status), so the tests exercise the app
 * through HTTP and the browser, not through our own data layer.
 */
if (existsSync(".env")) process.loadEnvFile(".env");

let pool: pg.Pool | null = null;
function db(): pg.Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (copy .env.example to .env and run `npm run db:up`)");
  pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  return pool;
}

export async function sql<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await db().query<T>(text, params)).rows;
}

export async function closeDb(): Promise<void> {
  await pool?.end();
  pool = null;
}

/** Deletes everything the tests created (sites, their audit rows, users, sessions, tokens, nonces). */
export async function deleteE2eData(): Promise<void> {
  const sites = await sql<{ id: string }>(`SELECT id FROM "Site" WHERE slug LIKE $1`, [`${E2E_SLUG_PREFIX}%`]);
  const users = await sql<{ id: string }>(`SELECT id FROM "User" WHERE email LIKE $1`, [`${E2E_SLUG_PREFIX}%@${E2E_EMAIL_DOMAIN}`]);
  const siteIds = sites.map((s) => s.id);
  const userIds = users.map((u) => u.id);
  if (siteIds.length) {
    await sql(`DELETE FROM "AuditLog" WHERE "siteId" = ANY($1)`, [siteIds]);
    await sql(`DELETE FROM "Site" WHERE id = ANY($1)`, [siteIds]);
  }
  if (userIds.length) {
    await sql(`DELETE FROM "Verification" WHERE value = ANY($1)`, [userIds]);
    await sql(`DELETE FROM "User" WHERE id = ANY($1)`, [userIds]);
  }
  await sql(`DELETE FROM "WebhookEvent" WHERE id LIKE 'provision:e2e%' OR id LIKE 'lms-webhook:e2e%'`);
  if (siteIds.length) await sql(`DELETE FROM "RateLimit" WHERE key = ANY($1)`, [siteIds.flatMap((id) => [`publish:${id}`, `domain:${id}`, `lms-sync:${id}`])]);
}
