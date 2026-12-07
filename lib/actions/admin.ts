"use server";

import { headers } from "next/headers";
import { refresh, updateTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { requireSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/roles";
import { siteTag } from "@/lib/content/queries";
import { adminUpdateSite } from "@/lib/db/platform";
import { writeAudit } from "@/lib/db/site-content";
import { forSite } from "@/lib/db/tenant";
import { errorResult, okResult, type ActionResult } from "@/lib/dashboard/action-result";
import { forgetSiteHost } from "@/lib/tenancy/resolve";
import { reportError } from "@/lib/monitoring/report";

/**
 * Super-admin console actions. Each one checks the platform role itself: an impersonated session
 * carries the teacher's user, so an admin who is impersonating someone can't use these until they
 * stop. Every action is audited against the site with the admin as actor.
 */

const siteIdSchema = z.string().min(8).max(64);

async function requireAdmin() {
  const session = await requireSession();
  if (!isSuperAdmin(session.user) || session.session.impersonatedBy) throw new Error("Super-admin only");
  return session.user;
}

async function guard(name: string, body: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await body();
  } catch (error) {
    unstable_rethrow(error);
    await reportError(error, { source: `admin.${name}` });
    return errorResult(error instanceof Error && error.message === "Super-admin only" ? "Only super-admins can do this." : "Something went wrong. Please try again.");
  }
}

/** Suspend (neutral 503, D26) or reactivate a site. Reactivating a never-published site makes it a draft again. */
export async function setSiteSuspended(siteId: string, suspended: boolean): Promise<ActionResult> {
  return guard("setSiteSuspended", async () => {
    const admin = await requireAdmin();
    const id = siteIdSchema.parse(siteId);
    const site = await forSite(id).site.findUnique({ where: { id }, select: { publishedSnapshotId: true } });
    if (!site) return errorResult("Site not found.");
    const status = suspended ? "SUSPENDED" : site.publishedSnapshotId ? "ACTIVE" : "DRAFT";
    const updated = await adminUpdateSite(id, { status });
    await writeAudit(id, { actorId: admin.id, action: suspended ? "admin.suspend" : "admin.unsuspend", entity: "Site", entityId: id, diff: { status } });
    forgetSiteHost(updated);
    updateTag(siteTag(id));
    refresh();
    return okResult(suspended ? `${updated.slug} is suspended.` : `${updated.slug} is back online.`);
  });
}

/** Change a site's plan. The footer credit follows the plan on the site's next publish. */
export async function setSitePlan(siteId: string, plan: string): Promise<ActionResult> {
  return guard("setSitePlan", async () => {
    const admin = await requireAdmin();
    const id = siteIdSchema.parse(siteId);
    const next = z.enum(["BASIC", "PRO"]).parse(plan);
    const updated = await adminUpdateSite(id, { plan: next });
    await writeAudit(id, { actorId: admin.id, action: "admin.plan", entity: "Site", entityId: id, diff: { plan: next } });
    refresh();
    return okResult(`${updated.slug} is now on ${next === "PRO" ? "Pro" : "Basic"}.`);
  });
}

/**
 * Sign in as a site's owner (Better Auth admin plugin). The session remembers the admin
 * (impersonatedBy), every edit is audited with impersonatorId, and the dashboard shows a banner
 * with "Stop impersonating". Admin accounts can't be impersonated.
 */
export async function impersonateOwner(siteId: string, userId: string): Promise<ActionResult> {
  return guard("impersonateOwner", async () => {
    const admin = await requireAdmin();
    const id = siteIdSchema.parse(siteId);
    const target = z.string().min(1).max(64).parse(userId);
    const owner = await forSite(id).membership.findFirst({ where: { userId: target }, select: { userId: true } });
    if (!owner) return errorResult("That user is not a member of this site.");
    await writeAudit(id, { actorId: admin.id, action: "admin.impersonate", entity: "User", entityId: target });
    await auth.api.impersonateUser({ body: { userId: target }, headers: await headers() });
    return okResult("Impersonating.", id);
  });
}

export async function stopImpersonating(): Promise<ActionResult> {
  try {
    await auth.api.stopImpersonating({ headers: await headers() });
    return okResult();
  } catch (error) {
    await reportError(error, { source: "admin.stopImpersonating" });
    return errorResult("Couldn't stop impersonating. Sign out instead.");
  }
}
