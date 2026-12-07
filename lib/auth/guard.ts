/**
 * The proxy's optimistic sign-in check for the dashboard host (pure, unit-tested). It only looks
 * for the session cookie: a forged or expired cookie still gets through here and is rejected by
 * requireUser()/requireSiteAccess() on the server, which remain the real checks.
 */
const PUBLIC_DASHBOARD_PATHS = new Set(["/sign-in", "/sign-up", "/welcome", "/robots.txt"]);

export function dashboardSignInRedirect(pathname: string, method: string, hasSessionCookie: boolean): string | null {
  if (hasSessionCookie) return null;
  // Only page loads: Server Actions (POST) answer with their own error, and the API isn't routed here.
  if (method !== "GET" && method !== "HEAD") return null;
  if (PUBLIC_DASHBOARD_PATHS.has(pathname) || pathname.startsWith("/_next/")) return null;
  return "/sign-in";
}
