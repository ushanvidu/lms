"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireSiteAccess } from "@/lib/auth/access";
import { publishSite } from "@/lib/content/publish";
import { siteTag } from "@/lib/content/queries";
import { writeAudit } from "@/lib/db/site-content";
import { forgetSiteHost } from "@/lib/tenancy/resolve";

export type PublishState = { status: "idle" | "ok" | "error"; message: string | null };

/**
 * Publish: freeze the site's current content into a new snapshot, then invalidate its public
 * pages by tag (`site:{id}`). updateTag gives the teacher read-your-writes on the next visit.
 */
export async function publishSiteAction(_prev: PublishState, form: FormData): Promise<PublishState> {
  const siteId = z.string().min(8).max(64).parse(form.get("siteId"));
  const actor = await requireSiteAccess(siteId, ["OWNER", "EDITOR"]);
  try {
    const snapshot = await publishSite(siteId, actor.userId);
    await writeAudit(siteId, { actorId: actor.userId, impersonatorId: actor.impersonatorId, action: "site.publish", entity: "SiteSnapshot", entityId: snapshot.id, diff: { version: snapshot.version } });
    updateTag(siteTag(siteId));
    refresh(); // re-render the dashboard page with the new state
    forgetSiteHost({ slug: snapshot.slug }); // a first publish makes the site reachable
    return { status: "ok", message: `Published version ${snapshot.version}.` };
  } catch (error) {
    console.error("[publish] failed", error);
    return { status: "error", message: "Publishing failed. Please try again." };
  }
}
