"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { okResult, type ActionResult } from "@/lib/dashboard/action-result";
import { afterEdit, editorContext, limitOrRefuse, parseInput, runAction } from "@/lib/dashboard/server";
import { publishSite } from "@/lib/content/publish";
import { siteTag } from "@/lib/content/queries";
import { forgetSiteHost } from "@/lib/tenancy/resolve";

/** Site-level dashboard actions: Publish, leads inbox, onboarding checklist. */

export async function publishSiteNow(siteId: string): Promise<ActionResult> {
  return runAction("publishSiteNow", async () => {
    const ctx = await editorContext(siteId);
    // Each publish rebuilds the site's cached pages; nobody needs more than this.
    await limitOrRefuse(`publish:${siteId}`, 30, 3600, "You've published many times in the last hour. Please wait a little before publishing again.");
    const snapshot = await publishSite(siteId, ctx.actor.userId);
    updateTag(siteTag(siteId));
    forgetSiteHost({ slug: snapshot.slug }); // a first publish makes the site reachable
    await afterEdit(ctx, { action: "site.publish", entity: "SiteSnapshot", entityId: snapshot.id, diff: { version: snapshot.version } });
    return okResult(snapshot.version === 1 ? "Your site is live!" : `Published (version ${snapshot.version}).`);
  });
}

export async function setLeadStatus(siteId: string, leadId: string, status: string): Promise<ActionResult> {
  return runAction("setLeadStatus", async () => {
    const ctx = await editorContext(siteId);
    const id = parseInput(z.string().min(8).max(64), leadId);
    const next = parseInput(z.enum(["NEW", "READ", "ARCHIVED"]), status);
    await ctx.db.lead.updateMany({ where: { id }, data: { status: next } });
    await afterEdit(ctx, { action: "lead.status", entity: "Lead", entityId: id, diff: { status: next } });
    return okResult();
  });
}

/** Checklist: "Share your link" is done once the teacher has used one of the share buttons. */
export async function markShared(siteId: string, channel: string): Promise<ActionResult> {
  return runAction("markShared", async () => {
    const ctx = await editorContext(siteId);
    const via = parseInput(z.enum(["whatsapp", "facebook", "copy"]), channel);
    await afterEdit(ctx, { action: "checklist.share", entity: "Site", entityId: siteId, diff: { via } });
    return okResult();
  });
}
