import { env } from "@/lib/env";

/**
 * LMS links on public sites. Phase 7 replaces these with the LmsAdapter (getLoginUrl,
 * getEnrollUrl); until then they are built from LMS_BASE_URL, and hidden when it isn't set.
 */
export function lmsLoginUrl(): string | null {
  const base = env().LMS_BASE_URL;
  return base ? new URL("/login", base).toString() : null;
}

export function lmsEnrolUrl(c: { enrollUrl: string | null; lmsClassId: string | null }): string | null {
  if (c.enrollUrl) return c.enrollUrl;
  const base = env().LMS_BASE_URL;
  return base && c.lmsClassId ? new URL(`/enrol/${encodeURIComponent(c.lmsClassId)}`, base).toString() : null;
}
