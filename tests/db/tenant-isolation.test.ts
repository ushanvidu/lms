import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { forSite, TenantScopeError } from "@/lib/db/tenant";
import { findLivePost, findLivePosts, loadAssets, loadSiteDraft } from "@/lib/db/site-content";
import { createEnquiryLead } from "@/lib/db/leads";

/**
 * Tenant isolation against a real database (phase 4 brief): two sites, and proof that
 * forSite(a) can't read, change or delete site b's rows, directly or through the data layer.
 * Uses throwaway sites (slug prefix "iso-test-") that are removed afterwards.
 */

const run = randomBytes(3).toString("hex");
const SLUG_PREFIX = "iso-test-";

type Fixture = { siteId: string; classId: string; venueId: string; postId: string; postSlug: string; leadId: string; assetId: string; faqId: string };
let a: Fixture;
let b: Fixture;

async function createSite(name: "a" | "b"): Promise<Fixture> {
  const site = await prisma.site.create({ data: { slug: `${SLUG_PREFIX}${name}-${run}`, status: "ACTIVE", isDemo: true }, select: { id: true } });
  const siteId = site.id;
  await prisma.siteSettings.create({ data: { siteId, town: { en: `Town ${name}` }, sectionOrder: [], enabledSections: [] } });
  const venue = await prisma.venue.create({ data: { siteId, name: { en: `Venue ${name}` }, address: { en: "1 Main St" }, town: "Galle" } });
  const cls = await prisma.class.create({
    data: { siteId, slug: `class-${name}`, subject: { en: `Maths ${name}` }, gradeOrBatch: { en: "2027 A/L" }, syllabus: "LOCAL", medium: "EN", type: "THEORY", mode: "PHYSICAL", venueId: venue.id, status: "OPEN", seatsLeft: 10 },
  });
  const postSlug = `post-${name}-${run}`;
  const post = await prisma.post.create({
    data: { siteId, slug: postSlug, title: { en: `Post ${name}` }, body: { en: { type: "doc", content: [] } }, kind: "NEWS", status: "PUBLISHED", publishedAt: new Date(Date.now() - 60_000) },
  });
  const lead = await prisma.lead.create({ data: { siteId, kind: "ENQUIRY", name: `Parent ${name}`, phone: "+94770000000" } });
  const asset = await prisma.asset.create({ data: { siteId, key: `sites/${siteId}/test-${run}.jpg`, mime: "image/jpeg", size: 1, width: 10, height: 10 } });
  const faq = await prisma.faq.create({ data: { siteId, question: { en: "Q?" }, answer: { en: "A." } } });
  return { siteId, classId: cls.id, venueId: venue.id, postId: post.id, postSlug, leadId: lead.id, assetId: asset.id, faqId: faq.id };
}

async function cleanup() {
  await prisma.site.deleteMany({ where: { slug: { startsWith: SLUG_PREFIX } } }); // rows cascade
}

beforeAll(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    throw new Error(`Database unreachable. Start it with \`npm run db:up\`. (${error instanceof Error ? error.message.split("\n")[0] : error})`);
  }
  await cleanup();
  a = await createSite("a");
  b = await createSite("b");
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("forSite reads see only their own site", () => {
  it("findMany / count return only site a's rows", async () => {
    const db = forSite(a.siteId);
    expect((await db.class.findMany({ select: { id: true } })).map((r) => r.id)).toEqual([a.classId]);
    expect((await db.lead.findMany({ select: { id: true } })).map((r) => r.id)).toEqual([a.leadId]);
    expect(await db.post.count()).toBe(1);
    expect(await db.faq.count({ where: { siteId: b.siteId } })).toBe(0); // naming site b matches nothing
  });

  it("site b's rows are invisible by id, slug or explicit siteId", async () => {
    const db = forSite(a.siteId);
    expect(await db.class.findUnique({ where: { id: b.classId } })).toBeNull();
    expect(await db.post.findFirst({ where: { slug: b.postSlug } })).toBeNull();
    expect(await db.lead.findMany({ where: { siteId: b.siteId } })).toEqual([]);
    expect(await db.lead.findMany({ where: { OR: [{ siteId: b.siteId }, { id: b.leadId }] } })).toEqual([]);
    expect(await db.siteSettings.findUnique({ where: { siteId: b.siteId } })).toBeNull();
    expect(await db.site.findUnique({ where: { id: b.siteId } })).toBeNull();
    expect(await db.site.findFirst({ where: { slug: `${SLUG_PREFIX}b-${run}` } })).toBeNull();
    await expect(db.class.findUniqueOrThrow({ where: { id: b.classId } })).rejects.toThrow();
  });

  it("aggregates and groupBy only count site a", async () => {
    const db = forSite(a.siteId);
    const agg = await db.class.aggregate({ _sum: { seatsLeft: true } });
    expect(agg._sum.seatsLeft).toBe(10);
    const groups = await db.lead.groupBy({ by: ["siteId"], _count: { _all: true } });
    expect(groups).toEqual([{ siteId: a.siteId, _count: { _all: 1 } }]);
  });
});

describe("forSite writes can't touch another site", () => {
  it("update and delete of site b's rows fail; updateMany/deleteMany change nothing", async () => {
    const db = forSite(a.siteId);
    await expect(db.class.update({ where: { id: b.classId }, data: { seatsLeft: 0 } })).rejects.toMatchObject({ code: "P2025" });
    await expect(db.faq.delete({ where: { id: b.faqId } })).rejects.toMatchObject({ code: "P2025" });
    expect(await db.class.updateMany({ where: { id: b.classId }, data: { seatsLeft: 0 } })).toEqual({ count: 0 });
    expect(await db.lead.deleteMany({ where: { id: b.leadId } })).toEqual({ count: 0 });
    expect(await db.site.update({ where: { id: a.siteId }, data: { isDemo: true } })).toMatchObject({ id: a.siteId });
    await expect(db.site.update({ where: { id: b.siteId }, data: { status: "SUSPENDED" } })).rejects.toMatchObject({ code: "P2025" });

    // Site b is untouched.
    expect(await prisma.class.findUnique({ where: { id: b.classId }, select: { seatsLeft: true } })).toEqual({ seatsLeft: 10 });
    expect(await prisma.faq.count({ where: { id: b.faqId } })).toBe(1);
    expect(await prisma.lead.count({ where: { id: b.leadId } })).toBe(1);
    expect(await prisma.site.findUnique({ where: { id: b.siteId }, select: { status: true } })).toEqual({ status: "ACTIVE" });
  });

  it("creates land in site a, and rows for site b are refused", async () => {
    const db = forSite(a.siteId);
    const faq = await db.faq.create({ data: { siteId: a.siteId, question: { en: "New?" }, answer: { en: "Yes." } } });
    expect((await prisma.faq.findUnique({ where: { id: faq.id }, select: { siteId: true } }))?.siteId).toBe(a.siteId);
    await expect(db.faq.create({ data: { siteId: b.siteId, question: { en: "x" }, answer: { en: "y" } } })).rejects.toBeInstanceOf(TenantScopeError);
    await expect(db.faq.createMany({ data: [{ siteId: a.siteId, question: {}, answer: {} }, { siteId: b.siteId, question: {}, answer: {} }] })).rejects.toBeInstanceOf(TenantScopeError);
    expect(await prisma.faq.count({ where: { siteId: b.siteId } })).toBe(1);
  });

  it("can't move a row to site b or attach site b's rows", async () => {
    const db = forSite(a.siteId);
    await expect(db.class.update({ where: { id: a.classId }, data: { siteId: b.siteId } })).rejects.toBeInstanceOf(TenantScopeError);
    await expect(db.site.update({ where: { id: a.siteId }, data: { classes: { connect: { id: b.classId } } } })).rejects.toBeInstanceOf(TenantScopeError);
    await expect(db.class.update({ where: { id: a.classId }, data: { venue: { connect: { id: b.venueId } } } })).rejects.toBeInstanceOf(TenantScopeError);
    expect((await prisma.class.findUnique({ where: { id: b.classId }, select: { siteId: true } }))?.siteId).toBe(b.siteId);
  });

  it("upsert with site b's id creates in site a instead of updating b", async () => {
    const db = forSite(a.siteId);
    const row = await db.faq.upsert({ where: { id: b.faqId }, create: { siteId: a.siteId, question: { en: "u" }, answer: { en: "u" } }, update: { sortOrder: 99 } });
    expect(row.siteId).toBe(a.siteId);
    expect(row.id).not.toBe(b.faqId);
    expect((await prisma.faq.findUnique({ where: { id: b.faqId }, select: { sortOrder: true } }))?.sortOrder).toBe(0);
  });

  it("interactive transactions keep the scope", async () => {
    const seen = await forSite(a.siteId).$transaction(async (tx) => {
      const found = await tx.class.findUnique({ where: { id: b.classId } });
      const updated = await tx.lead.updateMany({ data: { status: "READ" } });
      return { found, updated: updated.count };
    });
    expect(seen).toEqual({ found: null, updated: 1 });
    expect(await prisma.lead.findUnique({ where: { id: b.leadId }, select: { status: true } })).toEqual({ status: "NEW" });
  });
});

describe("forSite refuses what it can't scope", () => {
  it("needs a real site id", () => {
    expect(() => forSite("")).toThrow(TenantScopeError);
    expect(() => forSite(undefined as unknown as string)).toThrow(TenantScopeError);
  });

  it("can't create or delete sites", async () => {
    const db = forSite(a.siteId) as unknown as { site: { delete(args: object): Promise<unknown> } };
    await expect(db.site.delete({ where: { id: b.siteId } })).rejects.toBeInstanceOf(TenantScopeError);
  });

  it("doesn't reach platform models", async () => {
    const db = forSite(a.siteId) as unknown as { user: { findMany(): Promise<unknown> } };
    await expect(db.user.findMany()).rejects.toBeInstanceOf(TenantScopeError);
  });
});

describe("the data layer built on forSite", () => {
  it("loadSiteDraft returns only the site's own rows", async () => {
    const draft = await loadSiteDraft(a.siteId);
    expect(draft?.classes.map((c) => c.id)).toEqual([a.classId]);
    expect(draft?.venues.map((v) => v.id)).toEqual([a.venueId]);
  });

  it("asset and post lookups ignore other sites' ids and slugs", async () => {
    expect(await loadAssets(a.siteId, [a.assetId, b.assetId])).toEqual([expect.objectContaining({ id: a.assetId })]);
    expect(await findLivePost(a.siteId, b.postSlug, new Date())).toBeNull();
    expect((await findLivePosts(a.siteId, new Date(), 10)).map((p) => p.id)).toEqual([a.postId]);
  });

  it("an enquiry can't reference another site's class", async () => {
    const lead = await createEnquiryLead({ siteId: a.siteId, name: "Parent", phone: "+94771234567", classId: b.classId, message: undefined, locale: "en" });
    expect(await prisma.lead.findUnique({ where: { id: lead.id }, select: { siteId: true, classId: true } })).toEqual({ siteId: a.siteId, classId: null });
  });
});
