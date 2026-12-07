"use server";

import { z } from "zod";
import { DB_NULL } from "@/lib/db/tenant";
import { errorResult, okResult, type ActionResult } from "@/lib/dashboard/action-result";
import { afterEdit, assertOwnAssets, editorContext, InputError, parseInput, runAction, uniqueSlug } from "@/lib/dashboard/server";
import { LOCALES } from "@/lib/i18n/locales";
import type { TiptapDoc } from "@/lib/rich-text/doc";
import { colomboLocalToDate, postSchema } from "@/lib/validation/dashboard";
import { isEmptyDoc } from "@/lib/validation/rich-text";

/**
 * Posts are a live overlay (D7): saving one updates the public site at once through the posts
 * tag, without a Publish. DRAFT is hidden, PUBLISHED is live now, SCHEDULED goes live at its time
 * (the public queries compare publishedAt with the current time).
 */
export async function savePost(siteId: string, id: string | null, input: unknown): Promise<ActionResult> {
  return runAction("savePost", async () => {
    const ctx = await editorContext(siteId);
    const rowId = parseInput(z.string().min(8).max(64).nullable(), id);
    const v = parseInput(postSchema(ctx.defaultLocale), input);
    await assertOwnAssets(ctx, "coverAssetId", [v.coverAssetId]);

    const before = rowId ? await ctx.db.post.findFirst({ where: { id: rowId }, select: { status: true, publishedAt: true } }) : null;
    if (rowId && !before) throw new InputError(errorResult("This post no longer exists. Reload the page."));

    const taken = new Set((await ctx.db.post.findMany({ where: rowId ? { id: { not: rowId } } : {}, select: { slug: true } })).map((p) => p.slug));
    if (v.slug && taken.has(v.slug)) throw new InputError(errorResult("Another post uses this web address", { slug: "Already used by another post" }));
    const slug = v.slug || uniqueSlug(v.title.en ?? v.title[ctx.defaultLocale] ?? "", taken, "post");

    const body: Partial<Record<(typeof LOCALES)[number], TiptapDoc>> = {};
    for (const l of LOCALES) {
      const doc = v.body[l];
      if (doc && !isEmptyDoc(doc)) body[l] = doc;
    }
    if (v.status !== "DRAFT" && !body[ctx.defaultLocale]) {
      throw new InputError(errorResult("Write the post before publishing it.", { [`body.${ctx.defaultLocale}`]: "Write the post in your main language" }));
    }

    const publishedAt =
      v.status === "DRAFT" ? null
      : v.status === "SCHEDULED" ? colomboLocalToDate(v.publishAt)
      : before?.status === "PUBLISHED" && before.publishedAt ? before.publishedAt
      : new Date();

    const data = { slug, kind: v.kind, title: v.title, excerpt: v.excerpt ?? DB_NULL, body, coverAssetId: v.coverAssetId, status: v.status, publishedAt };
    let postId = rowId;
    if (rowId) {
      await ctx.db.post.updateMany({ where: { id: rowId }, data });
    } else {
      postId = (await ctx.db.post.create({ data: { ...data, siteId, authorId: ctx.actor.userId }, select: { id: true } })).id;
    }
    await afterEdit(ctx, { action: rowId ? "post.update" : "post.create", entity: "Post", entityId: postId, diff: { status: v.status, slug } }, { posts: true });
    const message = v.status === "DRAFT" ? "Draft saved." : v.status === "SCHEDULED" ? "Post scheduled." : "Post published.";
    return okResult(message, postId ?? undefined);
  });
}
