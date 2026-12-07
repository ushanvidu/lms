import { notFound } from "next/navigation";
import type { MemberRole } from "@/lib/generated/prisma/enums";
import { findMembershipRole } from "@/lib/db/platform";
import { requireSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/roles";

export type SiteActor = {
  userId: string;
  /** Set while a super-admin is impersonating this user (audit log). */
  impersonatorId: string | null;
  role: MemberRole | "SUPER_ADMIN";
};

/**
 * The signed-in user may act on this site with one of `roles` (super-admins always may).
 * Call it inside every Server Action and page that touches a site: proxy checks are not enough.
 * Without access it answers "not found", so the dashboard doesn't reveal which site ids exist.
 */
export async function requireSiteAccess(siteId: string, roles: readonly MemberRole[]): Promise<SiteActor> {
  const session = await requireSession();
  const base = { userId: session.user.id, impersonatorId: session.session.impersonatedBy ?? null };
  if (isSuperAdmin(session.user)) return { ...base, role: "SUPER_ADMIN" };
  const role = await findMembershipRole(session.user.id, siteId);
  if (!role || !roles.includes(role)) notFound();
  return { ...base, role };
}
