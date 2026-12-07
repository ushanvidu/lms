"use server";

import { z } from "zod";
import { DB_NULL } from "@/lib/db/tenant";
import { errorResult, okResult, type ActionResult } from "@/lib/dashboard/action-result";
import { afterEdit, assertOwnAssets, editorContext, InputError, parseInput, runAction, uniqueSlug, type EditorContext } from "@/lib/dashboard/server";
import {
  classSchema,
  faqSchema,
  galleryImageSchema,
  resultSchema,
  resourceSchema,
  testimonialSchema,
  venueSchema,
  videoSchema,
} from "@/lib/validation/dashboard";
import type { Localized } from "@/lib/validation/common";

/**
 * List editors: create/update one item, delete, reorder. Items are written through forSite, so an
 * id from another site matches nothing ("no longer exists"). Classes also update the live seats
 * overlay, so a class marked FULL shows at once; everything else waits for Publish.
 */

const itemId = z.string().min(8).max(64).nullable();

/** Kinds with a sortOrder column, as used by deleteItem / reorderItems. */
const SORTABLE = ["class", "venue", "result", "testimonial", "resource", "video", "gallery", "faq"] as const;
type SortableKind = (typeof SORTABLE)[number];
const kindSchema = z.enum([...SORTABLE, "post"]);

const ENTITY: Record<SortableKind | "post", string> = {
  class: "Class",
  venue: "Venue",
  result: "Result",
  testimonial: "Testimonial",
  resource: "Resource",
  video: "Video",
  gallery: "GalleryImage",
  faq: "Faq",
  post: "Post",
};

const gone = () => new InputError(errorResult("This item no longer exists. Reload the page."));
const pickText = (v: Localized, locale: keyof Localized) => v[locale] ?? v.en ?? v.si ?? v.ta ?? "";
/** "yyyy-mm-dd" -> midnight in Sri Lanka. */
const colomboDate = (d: string | null) => (d ? new Date(`${d}T00:00:00+05:30`) : null);

async function nextSortOrder(ctx: EditorContext, kind: SortableKind): Promise<number> {
  const args = { _max: { sortOrder: true } } as const;
  const max =
    kind === "class" ? (await ctx.db.class.aggregate(args))._max.sortOrder
    : kind === "venue" ? (await ctx.db.venue.aggregate(args))._max.sortOrder
    : kind === "result" ? (await ctx.db.result.aggregate(args))._max.sortOrder
    : kind === "testimonial" ? (await ctx.db.testimonial.aggregate(args))._max.sortOrder
    : kind === "resource" ? (await ctx.db.resource.aggregate(args))._max.sortOrder
    : kind === "video" ? (await ctx.db.video.aggregate(args))._max.sortOrder
    : kind === "gallery" ? (await ctx.db.galleryImage.aggregate(args))._max.sortOrder
    : (await ctx.db.faq.aggregate(args))._max.sortOrder;
  return (max ?? -1) + 1;
}

async function done(ctx: EditorContext, kind: SortableKind | "post", op: "create" | "update" | "delete" | "reorder", entityId: string | null, live: { seats?: boolean; posts?: boolean } = {}) {
  await afterEdit(ctx, { action: kind === "post" ? `post.${op}` : `edit.${kind}.${op}`, entity: ENTITY[kind], entityId }, live);
}

// ---------------------------------------------------------------- classes and venues

export async function saveClass(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("saveClass", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(itemId, id);
    const v = parseInput(classSchema(ctx.defaultLocale), input);
    if (v.venueId && (await ctx.db.venue.count({ where: { id: v.venueId } })) === 0) throw new InputError(errorResult("Choose a venue", { venueId: "Choose a venue" }));
    const taken = new Set((await ctx.db.class.findMany({ where: rowId ? { id: { not: rowId } } : {}, select: { slug: true } })).map((c) => c.slug));
    if (v.slug && taken.has(v.slug)) throw new InputError(errorResult("Another class uses this web address", { slug: "Already used by another class" }));
    const slug = v.slug || uniqueSlug(`${pickText(v.subject, "en")} ${pickText(v.gradeOrBatch, "en")}`, taken, "class");
    const data = {
      slug,
      subject: v.subject,
      gradeOrBatch: v.gradeOrBatch,
      description: v.description ?? DB_NULL,
      syllabus: v.syllabus,
      medium: v.medium,
      type: v.type,
      mode: v.mode,
      venueId: v.mode === "ONLINE" ? null : v.venueId,
      schedule: v.schedule,
      startDate: colomboDate(v.startDate),
      feeLkr: v.feeLkr,
      seatsTotal: v.seatsTotal,
      enrollUrl: v.enrollUrl,
      status: v.status,
    };
    if (rowId) {
      const { count } = await ctx.db.class.updateMany({ where: { id: rowId }, data });
      if (count === 0) throw gone();
      await done(ctx, "class", "update", rowId, { seats: true });
      return okResult("Class saved.", rowId);
    }
    const row = await ctx.db.class.create({ data: { ...data, siteId, sortOrder: await nextSortOrder(ctx, "class") }, select: { id: true } });
    await done(ctx, "class", "create", row.id, { seats: true });
    return okResult("Class added.", row.id);
  });
}

export async function saveVenue(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("saveVenue", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(itemId, id);
    const v = parseInput(venueSchema(ctx.defaultLocale), input);
    const data = { name: v.name, address: v.address ?? {}, town: v.town, mapUrl: v.mapUrl };
    if (rowId) {
      const { count } = await ctx.db.venue.updateMany({ where: { id: rowId }, data });
      if (count === 0) throw gone();
      await done(ctx, "venue", "update", rowId);
      return okResult("Venue saved.", rowId);
    }
    const row = await ctx.db.venue.create({ data: { ...data, siteId, sortOrder: await nextSortOrder(ctx, "venue") }, select: { id: true } });
    await done(ctx, "venue", "create", row.id);
    return okResult("Venue added.", row.id);
  });
}

// ---------------------------------------------------------------- results and testimonials

export async function saveResult(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("saveResult", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(itemId, id);
    const v = parseInput(resultSchema(ctx.defaultLocale), input);
    await assertOwnAssets(ctx, "photoAssetId", [v.photoAssetId]);
    const before = rowId ? await ctx.db.result.findFirst({ where: { id: rowId }, select: { consentGiven: true, consentRecordedAt: true } }) : null;
    if (rowId && !before) throw gone();
    const data = {
      year: v.year ?? new Date().getFullYear(),
      exam: v.exam,
      studentName: v.studentName,
      school: v.school,
      rankType: v.rankType,
      rank: v.rank,
      grade: v.grade,
      zScore: v.zScore,
      photoAssetId: v.photoAssetId,
      consentGiven: v.consentGiven,
      // When the teacher confirmed the parent's consent (kept while consent stays given).
      consentRecordedAt: v.consentGiven ? (before?.consentGiven && before.consentRecordedAt ? before.consentRecordedAt : new Date()) : null,
    };
    if (rowId) {
      await ctx.db.result.updateMany({ where: { id: rowId }, data });
      await done(ctx, "result", "update", rowId);
      return okResult("Result saved.", rowId);
    }
    const row = await ctx.db.result.create({ data: { ...data, siteId, sortOrder: await nextSortOrder(ctx, "result") }, select: { id: true } });
    await done(ctx, "result", "create", row.id);
    return okResult("Result added.", row.id);
  });
}

export async function saveTestimonial(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("saveTestimonial", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(itemId, id);
    const v = parseInput(testimonialSchema(ctx.defaultLocale), input);
    const data = { name: v.name, batch: v.batch, result: v.result, quote: v.quote, consentGiven: v.consentGiven };
    if (rowId) {
      const { count } = await ctx.db.testimonial.updateMany({ where: { id: rowId }, data });
      if (count === 0) throw gone();
      await done(ctx, "testimonial", "update", rowId);
      return okResult("Testimonial saved.", rowId);
    }
    const row = await ctx.db.testimonial.create({ data: { ...data, siteId, sortOrder: await nextSortOrder(ctx, "testimonial") }, select: { id: true } });
    await done(ctx, "testimonial", "create", row.id);
    return okResult("Testimonial added.", row.id);
  });
}

// ---------------------------------------------------------------- resources, videos, gallery, FAQ

export async function saveResource(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("saveResource", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(itemId, id);
    const v = parseInput(resourceSchema(ctx.defaultLocale), input);
    await assertOwnAssets(ctx, "assetId", [v.assetId], "any");
    const asset = v.assetId ? await ctx.db.asset.findFirst({ where: { id: v.assetId }, select: { size: true, mime: true } }) : null;
    const taken = new Set((await ctx.db.resource.findMany({ where: rowId ? { id: { not: rowId } } : {}, select: { slug: true } })).map((r) => r.slug));
    if (v.slug && taken.has(v.slug)) throw new InputError(errorResult("Another resource uses this web address", { slug: "Already used by another resource" }));
    const data = {
      slug: v.slug || uniqueSlug(pickText(v.title, "en"), taken, "resource"),
      title: v.title,
      description: v.description ?? DB_NULL,
      type: asset ? (asset.mime === "application/pdf" ? ("PDF" as const) : ("IMAGE" as const)) : v.type,
      url: asset ? null : v.url,
      assetId: v.assetId,
      size: asset?.size ?? null,
      gated: v.gated,
    };
    if (rowId) {
      const { count } = await ctx.db.resource.updateMany({ where: { id: rowId }, data });
      if (count === 0) throw gone();
      await done(ctx, "resource", "update", rowId);
      return okResult("Resource saved.", rowId);
    }
    const row = await ctx.db.resource.create({ data: { ...data, siteId, sortOrder: await nextSortOrder(ctx, "resource") }, select: { id: true } });
    await done(ctx, "resource", "create", row.id);
    return okResult("Resource added.", row.id);
  });
}

export async function saveVideo(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("saveVideo", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(itemId, id);
    const v = parseInput(videoSchema(ctx.defaultLocale), input);
    const data = { youtubeId: v.youtube!, title: v.title, description: v.description ?? DB_NULL, uploadDate: colomboDate(v.uploadDate) };
    if (rowId) {
      const { count } = await ctx.db.video.updateMany({ where: { id: rowId }, data });
      if (count === 0) throw gone();
      await done(ctx, "video", "update", rowId);
      return okResult("Video saved.", rowId);
    }
    const row = await ctx.db.video.create({ data: { ...data, siteId, sortOrder: await nextSortOrder(ctx, "video") }, select: { id: true } });
    await done(ctx, "video", "create", row.id);
    return okResult("Video added.", row.id);
  });
}

export async function saveGalleryImage(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("saveGalleryImage", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(itemId, id);
    const v = parseInput(galleryImageSchema, input);
    await assertOwnAssets(ctx, "assetId", [v.assetId]);
    const data = { assetId: v.assetId, caption: v.caption ?? DB_NULL };
    if (rowId) {
      const { count } = await ctx.db.galleryImage.updateMany({ where: { id: rowId }, data });
      if (count === 0) throw gone();
      await done(ctx, "gallery", "update", rowId);
      return okResult("Photo saved.", rowId);
    }
    const row = await ctx.db.galleryImage.create({ data: { ...data, siteId, sortOrder: await nextSortOrder(ctx, "gallery") }, select: { id: true } });
    await done(ctx, "gallery", "create", row.id);
    return okResult("Photo added.", row.id);
  });
}

export async function saveFaq(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("saveFaq", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(itemId, id);
    const v = parseInput(faqSchema(ctx.defaultLocale), input);
    if (rowId) {
      const { count } = await ctx.db.faq.updateMany({ where: { id: rowId }, data: v });
      if (count === 0) throw gone();
      await done(ctx, "faq", "update", rowId);
      return okResult("Question saved.", rowId);
    }
    const row = await ctx.db.faq.create({ data: { ...v, siteId, sortOrder: await nextSortOrder(ctx, "faq") }, select: { id: true } });
    await done(ctx, "faq", "create", row.id);
    return okResult("Question added.", row.id);
  });
}

// ---------------------------------------------------------------- delete and reorder

export async function deleteItem(siteId: string, kind: string, id: string): Promise<ActionResult> {
  return runAction("deleteItem", async () => {
    const ctx = await editorContext(siteId);
    const k = parseInput(kindSchema, kind);
    const rowId = parseInput(z.string().min(8).max(64), id);
    const where = { where: { id: rowId } };
    const { count } =
      k === "class" ? await ctx.db.class.deleteMany(where)
      : k === "venue" ? await ctx.db.venue.deleteMany(where)
      : k === "result" ? await ctx.db.result.deleteMany(where)
      : k === "testimonial" ? await ctx.db.testimonial.deleteMany(where)
      : k === "resource" ? await ctx.db.resource.deleteMany(where)
      : k === "video" ? await ctx.db.video.deleteMany(where)
      : k === "gallery" ? await ctx.db.galleryImage.deleteMany(where)
      : k === "faq" ? await ctx.db.faq.deleteMany(where)
      : await ctx.db.post.deleteMany(where);
    if (count === 0) throw gone();
    await done(ctx, k, "delete", rowId, { seats: k === "class", posts: k === "post" });
    return okResult("Deleted.");
  });
}

/** Saves a drag-and-drop order: `ids` top to bottom. Ids from other sites are ignored by forSite. */
export async function reorderItems(siteId: string, kind: string, ids: unknown): Promise<ActionResult> {
  return runAction("reorderItems", async () => {
    const ctx = await editorContext(siteId);
    const k = parseInput(z.enum(SORTABLE), kind);
    const order = parseInput(z.array(z.string().min(8).max(64)).max(500), ids);
    await ctx.db.$transaction(async (tx) => {
      for (const [sortOrder, id] of order.entries()) {
        const args = { where: { id }, data: { sortOrder } };
        if (k === "class") await tx.class.updateMany(args);
        else if (k === "venue") await tx.venue.updateMany(args);
        else if (k === "result") await tx.result.updateMany(args);
        else if (k === "testimonial") await tx.testimonial.updateMany(args);
        else if (k === "resource") await tx.resource.updateMany(args);
        else if (k === "video") await tx.video.updateMany(args);
        else if (k === "gallery") await tx.galleryImage.updateMany(args);
        else await tx.faq.updateMany(args);
      }
    });
    await done(ctx, k, "reorder", null);
    return okResult("Order saved.");
  });
}
