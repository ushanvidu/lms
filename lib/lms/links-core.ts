/** Login and enrol links built from the LMS base URL; both drivers use them. Pure. */
export function lmsLinks(baseUrl: string | undefined) {
  return {
    getLoginUrl: (): string | null => (baseUrl ? new URL("/login", baseUrl).toString() : null),
    getEnrollUrl: (lmsClassId: string): string | null => (baseUrl && lmsClassId ? new URL(`/enrol/${encodeURIComponent(lmsClassId)}`, baseUrl).toString() : null),
  };
}
