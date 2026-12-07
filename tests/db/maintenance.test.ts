import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { forSite } from "@/lib/db/tenant";
import { consumeRateLimitDetailed } from "@/lib/db/rate-limit";
import { pendingDomainSites, pruneExpired, sitesWithPostsDue } from "@/lib/db/maintenance";
import { publicFormSite } from "@/lib/db/leads";

/** Phase 8: rate limits, the maintenance job's queries, public-form site lookup. Slug prefix "mnt-test-". */

const run = randomBytes(3).toString("hex");
const SLUG_PREFIX = "mnt-test-";
const KEY = `test:${run}`;
let siteId: string;

beforeAll(async () => {
  await prisma.site.deleteMany({ where: { slug: { startsWith: SLUG_PREFIX } } });
  const site = await prisma.site.create({ data: { slug: `${SLUG_PREFIX}${run}`, status: "ACTIVE", isDemo: true }, select: { id: true } });
  siteId = site.id;
});

afterAll(async () => {
  await prisma.site.deleteMany({ where: { slug: { startsWith: SLUG_PREFIX } } });
  await prisma.rateLimit.deleteMany({ where: { key: { startsWith: KEY } } });
  await prisma.webhookEvent.deleteMany({ where: { id: { startsWith: `${KEY}:` } } });
  await prisma.$disconnect();
});

describe("rate limits", () => {
  it("allows up to the limit, then says how long to wait", async () => {
    const key = `${KEY}:a`;
    expect(await consumeRateLimitDetailed(key, 2, 60)).toEqual({ allowed: true, retryAfter: null });
    expect((await consumeRateLimitDetailed(key, 2, 60)).allowed).toBe(true);
    const third = await consumeRateLimitDetailed(key, 2, 60);
    expect(third.allowed).toBe(false);
    expect(third.retryAfter).toBeGreaterThan(0);
    expect(third.retryAfter).toBeLessThanOrEqual(60);
  });

  it("starts a new window once the old one has passed", async () => {
    const key = `${KEY}:b`;
    await prisma.rateLimit.create({ data: { key, windowStart: new Date(Date.now() - 120_000), count: 99 } });
    expect((await consumeRateLimitDetailed(key, 2, 60)).allowed).toBe(true);
  });
});

describe("maintenance", () => {
  it("prunes old rate-limit windows and nonces but keeps current ones", async () => {
    await prisma.rateLimit.create({ data: { key: `${KEY}:old`, windowStart: new Date(Date.now() - 2 * 86_400_000), count: 1 } });
    await prisma.rateLimit.create({ data: { key: `${KEY}:new`, windowStart: new Date(), count: 1 } });
    await prisma.webhookEvent.create({ data: { id: `${KEY}:old`, source: "test", receivedAt: new Date(Date.now() - 2 * 86_400_000) } });
    await prisma.webhookEvent.create({ data: { id: `${KEY}:new`, source: "test" } });
    const result = await pruneExpired();
    expect(result.rateLimits).toBeGreaterThanOrEqual(1);
    expect(await prisma.rateLimit.findUnique({ where: { key: `${KEY}:old` } })).toBeNull();
    expect(await prisma.rateLimit.findUnique({ where: { key: `${KEY}:new` } })).not.toBeNull();
    expect(await prisma.webhookEvent.findUnique({ where: { id: `${KEY}:old` } })).toBeNull();
    expect(await prisma.webhookEvent.findUnique({ where: { id: `${KEY}:new` } })).not.toBeNull();
  });

  it("deletes page views past the retention period only", async () => {
    const db = forSite(siteId);
    await db.pageViewDaily.create({ data: { siteId, day: new Date("2020-01-01"), path: "/", views: 3 } });
    await db.pageViewDaily.create({ data: { siteId, day: new Date(), path: "/", views: 1 } });
    await pruneExpired();
    expect(await db.pageViewDaily.count()).toBe(1);
  });

  it("finds sites whose scheduled posts just became due", async () => {
    const db = forSite(siteId);
    const now = new Date();
    await db.post.create({ data: { siteId, slug: `due-${run}`, title: { en: "Due" }, body: {}, kind: "NEWS", status: "SCHEDULED", publishedAt: new Date(now.getTime() - 60_000) } });
    await db.post.create({ data: { siteId, slug: `later-${run}`, title: { en: "Later" }, body: {}, kind: "NEWS", status: "SCHEDULED", publishedAt: new Date(now.getTime() + 3_600_000) } });
    expect(await sitesWithPostsDue(new Date(now.getTime() - 30 * 60_000), now)).toContain(siteId);
    expect(await sitesWithPostsDue(new Date(now.getTime() - 30 * 60_000), new Date(now.getTime() - 120_000))).not.toContain(siteId);
  });

  it("lists pending custom domains for the automatic re-check", async () => {
    await prisma.site.update({ where: { id: siteId }, data: { customDomain: `mnt-${run}.example`, domainStatus: "PENDING" } });
    expect(await pendingDomainSites(1000)).toContain(siteId);
  });
});

describe("public forms", () => {
  it("only accept on published sites, and know when the site is on its own domain", async () => {
    expect(await publicFormSite(siteId)).toBeNull(); // not published yet
    const db = forSite(siteId);
    const snapshot = await db.siteSnapshot.create({ data: { siteId, version: 1, data: {} }, select: { id: true } });
    await prisma.site.update({ where: { id: siteId }, data: { publishedSnapshotId: snapshot.id, customDomain: `mnt-${run}.example`, domainStatus: "VERIFIED" } });
    expect(await publicFormSite(siteId)).toEqual({ onCustomDomain: true });
    await prisma.site.update({ where: { id: siteId }, data: { domainStatus: "PENDING" } });
    expect(await publicFormSite(siteId)).toEqual({ onCustomDomain: false });
  });
});
