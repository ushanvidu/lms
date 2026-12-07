import { lms } from "@/lib/lms";

/** LMS links on public sites, through the LMS adapter. Null hides the link. */
export function lmsLoginUrl(): string | null {
  return lms().getLoginUrl();
}

export function lmsEnrolUrl(c: { enrollUrl: string | null; lmsClassId: string | null }): string | null {
  if (c.enrollUrl) return c.enrollUrl;
  return c.lmsClassId ? lms().getEnrollUrl(c.lmsClassId) : null;
}
