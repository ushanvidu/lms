import { closeDb, deleteE2eData, sql } from "./db";

/** The seeded demo sites must exist (npm run db:seed); leftovers of an aborted run are removed. */
export default async function globalSetup() {
  const demo = await sql<{ slug: string }>(`SELECT slug FROM "Site" WHERE slug IN ('kavindu-maths', 'dilani-scholarship') AND "publishedSnapshotId" IS NOT NULL`);
  if (demo.length !== 2) throw new Error("Seed the database first: npm run db:seed");
  await deleteE2eData();
  // Sign-in rate limits are per IP, and every local run comes from the same one: start afresh.
  await sql(`DELETE FROM "RateLimit" WHERE key LIKE 'auth:%'`);
  await closeDb();
}
