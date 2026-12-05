/**
 * Platform roles live on User.role (written by the Better Auth admin plugin).
 * Site roles (OWNER, EDITOR) live on Membership.role.
 */
export const PLATFORM_ROLES = { USER: "user", SUPER_ADMIN: "admin" } as const;

export type PlatformRole = (typeof PLATFORM_ROLES)[keyof typeof PLATFORM_ROLES];

export function isSuperAdmin(user: { role?: string | null } | null | undefined): boolean {
  return user?.role === PLATFORM_ROLES.SUPER_ADMIN;
}
