import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { forSite } from "@/lib/db/tenant";
import { recordPageView, recordWebhookNonce } from "@/lib/db/platform";
import { createDownloadLead, findGatedResource } from "@/lib/db/leads";
import { applyLmsClasses } from "@/lib/lms/sync";
import type { LmsClass } from "@/lib/lms/types";

/** Phase 7 data paths against the real database. Throwaway sites use the slug prefix "lms-test-". */

const run = randomBytes(3).toString("hex");
const SLUG_PREFIX = "lms-test-";
let siteId: string;
let slug: string;

const lmsClass = (id: string, seatsLeft: number, status: LmsClass["status"] = "OPEN"): LmsClass => ({
  id,
  subject: "Physics",
  batch: "2027 A/L (sample)",
  medium: "EN",
  mode: "PHYSICAL",
  type: "THEORY",
  schedule: [{ day: 6, start: "08:00", end: "10:00" }],
  startDate: null,
  feeLkr: 2000,
  seatsTotal: 50,
  seatsLeft,
  status,
});

beforeAll(async () => {
  await prisma.site.deleteMany({ where: { slug: { startsWith: SLUG_PREFIX } } });
  slug = `${SLUG_PREFIX}${run}`;
  const site = await prisma.site.create({ data: { slug, status: "ACTIVE", isDemo: true, plan: "PRO" }, select: { id: true } });
  siteId = site.id;
});

afterAll(async () => {
  await prisma.site.deleteMany({ where: { slug: { startsWith: SLUG_PREFIX } } });
  await prisma.webhookEvent.deleteMany({ where: { id: { startsWith: `test:${run}:` } } });
  await prisma.$disconnect();
});

describe("LMS class sync", () => {
  it("imports new classes as drafts, then only reports real changes", async () => {
    expect(await applyLmsClasses(siteId, [lmsClass("C-1", 10), lmsClass("C-2", 5)])).toEqual({ created: 2, updated: 0 });
    expect(await applyLmsClasses(siteId, [lmsClass("C-1", 10), lmsClass("C-2", 5)])).toEqual({ created: 0, updated: 0 });
    expect(await applyLmsClasses(siteId, [lmsClass("C-1", 0, "FULL")])).toEqual({ created: 0, updated: 1 });
    const rows = await forSite(siteId).class.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, status: true, seatsLeft: true, lmsClassId: true } });
    // A draft keeps its status whatever the LMS says; seats still follow it.
    expect(rows).toEqual([
      { slug: "physics-2027-a-l-sample", status: "DRAFT", seatsLeft: 0, lmsClassId: "C-1" },
      { slug: "physics-2027-a-l-sample-2", status: "DRAFT", seatsLeft: 5, lmsClassId: "C-2" },
    ]);
  });
});

describe("webhook nonces", () => {
  it("accepts a nonce once", async () => {
    expect(await recordWebhookNonce("test", `${run}:nonce-1`)).toBe(true);
    expect(await recordWebhookNonce("test", `${run}:nonce-1`)).toBe(false);
  });
});

describe("page views", () => {
  it("adds up per day and path, and ignores unknown slugs", async () => {
    await recordPageView(slug, "2026-12-07", "/");
    await recordPageView(slug, "2026-12-07", "/");
    await recordPageView(slug, "2026-12-07", "/si");
    await recordPageView(`${slug}-missing`, "2026-12-07", "/");
    const rows = await forSite(siteId).pageViewDaily.findMany({ orderBy: { path: "asc" }, select: { path: true, views: true } });
    expect(rows).toEqual([
      { path: "/", views: 2 },
      { path: "/si", views: 1 },
    ]);
  });
});

describe("gated resources", () => {
  it("only finds gated resources of a published site, and records the download", async () => {
    const db = forSite(siteId);
    const gated = await db.resource.create({ data: { siteId, slug: "paper", title: { en: "Paper" }, type: "LINK", url: "https://example.com/paper.pdf", gated: true }, select: { id: true } });
    const open = await db.resource.create({ data: { siteId, slug: "notes", title: { en: "Notes" }, type: "LINK", url: "https://example.com/notes.pdf" }, select: { id: true } });
    expect(await findGatedResource(siteId, gated.id)).toBeNull(); // no published snapshot yet

    const snapshot = await db.siteSnapshot.create({ data: { siteId, version: 1, data: {} }, select: { id: true } });
    await db.site.update({ where: { id: siteId }, data: { publishedSnapshotId: snapshot.id } });
    expect(await findGatedResource(siteId, gated.id)).toEqual({ plan: "PRO", url: "https://example.com/paper.pdf", assetKey: null, onCustomDomain: false });
    expect(await findGatedResource(siteId, open.id)).toBeNull();

    await createDownloadLead({ siteId, resourceId: gated.id, locale: "en", name: "Sample Parent", phone: "+94770000000" });
    expect(await db.resource.findFirst({ where: { id: gated.id }, select: { downloadCount: true } })).toEqual({ downloadCount: 1 });
    expect(await db.lead.count({ where: { kind: "RESOURCE_DOWNLOAD", resourceId: gated.id } })).toBe(1);
  });
});
