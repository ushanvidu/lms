import { revalidateTag } from "next/cache";
import { seatsTag, siteTag } from "@/lib/content/queries";
import { findSiteByExternalId, updateSitePlan, writePlatformAudit } from "@/lib/db/platform";
import { forSite } from "@/lib/db/tenant";
import { liveUpdateFromLms } from "@/lib/lms/map";
import type { WebhookEvent } from "@/lib/validation/lms";

export type EventOutcome = { index: number; status: "applied" | "ignored"; reason?: string };

/**
 * Apply LMS events in order. Unknown teachers or classes are "ignored", not errors: the LMS may
 * know classes the teacher never imported. Seats and status are live overlays (no Publish needed);
 * a plan change applies at once to plan checks and at the next publish to the footer and theme.
 */
export async function applyWebhookEvents(events: readonly WebhookEvent[]): Promise<EventOutcome[]> {
  const outcomes: EventOutcome[] = [];
  const touchedSeats = new Set<string>();
  const touchedSites = new Set<string>();
  const sites = new Map<string, Awaited<ReturnType<typeof findSiteByExternalId>>>();

  for (const [index, event] of events.entries()) {
    if (!sites.has(event.teacherExternalId)) sites.set(event.teacherExternalId, await findSiteByExternalId(event.teacherExternalId));
    const site = sites.get(event.teacherExternalId);
    if (!site) {
      outcomes.push({ index, status: "ignored", reason: "unknown_teacher" });
      continue;
    }

    if (event.type === "plan.changed") {
      if (site.plan !== event.plan) {
        await updateSitePlan(site.id, event.plan);
        await writePlatformAudit(site.id, "lms.plan", "Site", site.id, { from: site.plan, to: event.plan });
        site.plan = event.plan;
        touchedSites.add(site.id);
      }
      outcomes.push({ index, status: "applied" });
      continue;
    }

    const db = forSite(site.id);
    const current = await db.class.findFirst({ where: { lmsClassId: event.lmsClassId }, select: { id: true, status: true, seatsTotal: true, seatsLeft: true } });
    if (!current) {
      outcomes.push({ index, status: "ignored", reason: "unknown_class" });
      continue;
    }
    // A class removed in the LMS closes here; the teacher's page for it stays until they delete it.
    const data = event.type === "class.removed" ? liveUpdateFromLms(current, { status: "CLOSED" }) : liveUpdateFromLms(current, event);
    if (Object.keys(data).length > 0) {
      await db.class.updateMany({ where: { id: current.id }, data });
      await writePlatformAudit(site.id, `lms.${event.type}`, "Class", current.id, data);
      touchedSeats.add(site.id);
    }
    outcomes.push({ index, status: "applied" });
  }

  for (const id of touchedSeats) revalidateTag(seatsTag(id), "max");
  for (const id of touchedSites) revalidateTag(siteTag(id), "max");
  return outcomes;
}
