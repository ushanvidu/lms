"use server";

import { afterEdit, editorContext, limitOrRefuse, runAction } from "@/lib/dashboard/server";
import { errorResult, okResult, type ActionResult } from "@/lib/dashboard/action-result";
import { applyLmsClasses, fetchLmsClasses } from "@/lib/lms/sync";

/** "Sync from LMS" on the Classes page: import new LMS classes as drafts, refresh seats. */
export async function syncClassesFromLms(siteId: string): Promise<ActionResult> {
  return runAction("syncClassesFromLms", async () => {
    const ctx = await editorContext(siteId);
    await limitOrRefuse(`lms-sync:${siteId}`, 20, 3600);
    const site = await ctx.db.site.findUnique({ where: { id: siteId }, select: { externalId: true } });
    if (!site?.externalId) return errorResult("This site isn't linked to an LMS account.");
    const classes = await fetchLmsClasses(site.externalId);
    if (!classes) return errorResult("Class import from the LMS isn't connected yet.");
    const r = await applyLmsClasses(siteId, classes);
    if (r.created === 0 && r.updated === 0) return okResult("Your classes already match the LMS.");
    await afterEdit(ctx, { action: "edit.class.import", entity: "Class", diff: r }, { seats: true });
    const parts = [r.created ? `${r.created} new class${r.created === 1 ? "" : "es"} added as drafts` : null, r.updated ? `${r.updated} updated` : null].filter(Boolean);
    return okResult(`${parts.join(", ")}.`);
  });
}
