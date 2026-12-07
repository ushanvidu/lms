import { notFound } from "next/navigation";
import type { MemberRole } from "@/lib/generated/prisma/enums";
import { findMembershipRole } from "@/lib/db/platform";
import { getSession, requireSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/roles";
import type { AuthSession } from "@/lib/auth/server";

export type SiteActor = {
  userId: string;
  /** Set while a super-admin is impersonating this user (audit log). */
  impersonatorId: string | null;
  role: MemberRole | "SUPER_ADMIN";
};

/** Every site role: owners manage the domain and members; editors edit content and publish. */
export const ANY_SITE_ROLE: readonly MemberRole[] = ["OWNER", "EDITOR"];

async function actorFor(session: AuthSession, siteId: string, roles: readonly MemberRole[]): Promise<SiteActor | null> {
  const base = { userId: session.user.id, impersonatorId: session.session.impersonatedBy ?? null };
  if (isSuperAdmin(session.user)) return { ...base, role: "SUPER_ADMIN" };
  const role = await findMembershipRole(session.user.id, siteId);
  return role && roles.includes(role) ? { ...base, role } : null;
}

/**
 * The signed-in user may act on this site with one of `roles` (super-admins always may).
 * Call it inside every Server Action and page that touches a site: proxy checks are not enough.
 * Without access it answers "not found", so the dashboard doesn't reveal which site ids exist.
 */
export async function requireSiteAccess(siteId: string, roles: readonly MemberRole[]): Promise<SiteActor> {
  const actor = await actorFor(await requireSession(), siteId, roles);
  if (!actor) notFound();
  return actor;
}

/** The same check for Route Handlers (uploads, CSV export): null instead of redirect/notFound. */
export async function siteAccess(siteId: string, roles: readonly MemberRole[]): Promise<SiteActor | null> {
  const session = await getSession();
  return session ? actorFor(session, siteId, roles) : null;
}
