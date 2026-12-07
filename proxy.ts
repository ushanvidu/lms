import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { classifyHost, type HostKind, matchDetailPath, matchPathFallback, normalizeHost, siteNotFoundPath, sitePath } from "@/lib/tenancy/host";
import { decideSiteRoute, type SiteHostRecord, type SiteRequest, type SiteRouteDecision } from "@/lib/tenancy/route";
import { hasDetailSlug, resolveSiteByDomain, resolveSiteBySlug } from "@/lib/tenancy/resolve";
import { unavailableResponse } from "@/lib/tenancy/unavailable";
import { devPagesEnabled, env, pathFallbackEnabled, platformOrigins, platformProtocol, type Env } from "@/lib/env";
import { PREVIEW_COOKIE, verifyPreview } from "@/lib/preview/token";
import { getSessionCookie } from "better-auth/cookies";
import { colomboDay, countablePageView } from "@/lib/analytics/page-view";
import { recordPageView } from "@/lib/db/platform";
import { dashboardSignInRedirect } from "@/lib/auth/guard";
import { securityHeaders, type Surface } from "@/lib/security/headers";
import { reportError } from "@/lib/monitoring/report";

/**
 * Host-based routing (docs/architecture.md §1).
 *
 *   platform host    -> /platform/...; /s/{slug}/... is the path fallback (dev; redirect in production)
 *   preview host     -> /platform/...; /s/{slug}/... always serves the site (*.vercel.app)
 *   app. host        -> /dashboard/... (signed out: 307 to /sign-in, by session cookie only)
 *   {slug}. host     -> the site, or a 301 to its verified custom domain
 *   custom domain    -> the site when the domain is VERIFIED (www/apex twin 301s to it)
 *   suspended site   -> neutral 503 page; unknown or unpublished -> branded 404
 *   unknown /posts|classes|resources/{slug} -> the site's own 404 with a real 404 status
 *   {slug}. host + preview cookie -> the site's draft, whatever its status (dashboard preview)
 *
 * Search engines: the dashboard, preview hosts, the /s/{slug} mirror and every 404 get
 * `X-Robots-Tag: noindex` (pages also carry the robots meta tag); /robots.txt, /sitemap.xml
 * and /llms.txt of a site host go to that site's route handlers (lib/tenancy/host.ts sitePath).
 *
 * Every response also gets the security headers of its surface (lib/security/headers.ts):
 * CSP, HSTS, nosniff, referrer and permissions policies, framing rules.
 *
 * The decision itself is pure (lib/tenancy/route.ts); this file only does I/O.
 */
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const e = env();
  const host = classifyHost(request.headers.get("host"), e.PLATFORM_DOMAIN);
  const response = await route(request, event, e, host);
  const surface: Surface = host.kind === "app" ? "dashboard" : host.kind === "subdomain" || host.kind === "custom" || isPathFallback(host, request) ? "site" : "platform";
  for (const [name, value] of Object.entries(securityHeaders(surface, securityOptions(e, host.kind === "custom")))) {
    if (!response.headers.has(name)) response.headers.set(name, value);
  }
  return response;
}

function isPathFallback(host: HostKind, request: NextRequest): boolean {
  return (host.kind === "platform" || host.kind === "preview") && matchPathFallback(request.nextUrl.pathname) !== null;
}

function securityOptions(e: Env, customDomain: boolean) {
  return {
    platformDomain: e.PLATFORM_DOMAIN,
    dev: e.NODE_ENV === "development",
    https: platformProtocol(e.PLATFORM_DOMAIN) === "https",
    assetOrigin: e.R2_PUBLIC_URL,
    turnstile: Boolean(e.TURNSTILE_SITE_KEY),
    customDomain,
  };
}

async function route(request: NextRequest, event: NextFetchEvent, e: Env, host: HostKind): Promise<Response> {
  const { PLATFORM_DOMAIN } = e;
  const url = request.nextUrl.clone();
  const path = url.pathname === "/" ? "" : url.pathname;
  const base = { search: url.search, method: request.method };

  switch (host.kind) {
    case "platform":
    case "preview": {
      const fallback = matchPathFallback(url.pathname);
      if (fallback) {
        const enabled = host.kind === "preview" || pathFallbackEnabled(e);
        const site = await lookup(() => resolveSiteBySlug(fallback.slug));
        const decision = await checkDetail(decide({ ...base, via: "path", host: "", pathname: fallback.rest, pathFallbackEnabled: enabled }, site, PLATFORM_DOMAIN), site, fallback.rest);
        // The mirror only exists for previews and dev; the real address is the one to index.
        return respond(url, decision, { noindex: true });
      }
      // Internal tools (/dev/themes) live outside the three product roots.
      if (host.kind === "platform" && (url.pathname === "/dev" || url.pathname.startsWith("/dev/")) && devPagesEnabled(e)) return NextResponse.next();
      url.pathname = `/platform${path}`;
      return NextResponse.rewrite(url, host.kind === "preview" ? NOINDEX : undefined);
    }
    case "app": {
      // Signed out: a real 307 to the sign-in page instead of streaming the shell first.
      const signIn = dashboardSignInRedirect(url.pathname, request.method, getSessionCookie(request) !== null);
      if (signIn) return NextResponse.redirect(new URL(signIn, platformOrigins(PLATFORM_DOMAIN).app), { status: 307, headers: NOINDEX.headers });
      url.pathname = `/dashboard${path}`;
      return NextResponse.rewrite(url, NOINDEX);
    }
    case "www":
      return NextResponse.redirect(new URL(`${url.pathname}${url.search}`, platformOrigins(PLATFORM_DOMAIN).marketing), 308);
    case "subdomain": {
      const site = await lookup(() => resolveSiteBySlug(host.slug));
      if (site === LOOKUP_FAILED) {
        // Database trouble: let the (cached) page render rather than take every site down.
        return respond(url, { action: "rewrite", pathname: sitePath(host.slug, url.pathname) });
      }
      const preview = verifyPreview(request.cookies.get(PREVIEW_COOKIE)?.value, "session", e.BETTER_AUTH_SECRET)?.slug === host.slug;
      const decision = decide({ ...base, via: "subdomain", host: host.slug, pathname: url.pathname, preview }, site, PLATFORM_DOMAIN);
      // Draft content: no slug check (classes and posts may not be published yet), never cached.
      if (preview) return respond(url, decision, { noindex: true, privateNoStore: true });
      const checked = await checkDetail(decision, site, url.pathname);
      countView(event, request, host.slug, checked);
      return respond(url, checked);
    }
    case "custom": {
      const domain = normalizeHost(host.domain);
      const site = await lookup(() => resolveSiteByDomain(domain));
      if (site === LOOKUP_FAILED) return unavailableResponse();
      const checked = await checkDetail(decide({ ...base, via: "custom", host: domain, pathname: url.pathname }, site, PLATFORM_DOMAIN), site, url.pathname);
      if (site) countView(event, request, site.slug, checked);
      return respond(url, checked);
    }
    case "invalid":
      return respond(url, { action: "not-found" });
  }
}

const LOOKUP_FAILED = Symbol("lookup-failed");

/** Analytics (lib/analytics): count served pages after the response, never delaying it. */
function countView(event: NextFetchEvent, request: NextRequest, slug: string, decision: SiteRouteDecision): void {
  if (decision.action !== "rewrite" || decision.notFound) return;
  const path = countablePageView(request.method, request.nextUrl.pathname, request.headers);
  if (!path) return;
  event.waitUntil(recordPageView(slug, colomboDay(new Date()), path).catch((error: unknown) => reportError(error, { source: "proxy.pageView" })));
}

async function lookup(load: () => Promise<SiteHostRecord | null>): Promise<SiteHostRecord | null | typeof LOOKUP_FAILED> {
  try {
    return await load();
  } catch (error) {
    await reportError(error, { source: "proxy.lookup" });
    return LOOKUP_FAILED;
  }
}

function decide(req: SiteRequest, site: SiteHostRecord | null | typeof LOOKUP_FAILED, platformDomain: string): SiteRouteDecision {
  if (site === LOOKUP_FAILED) return { action: "unavailable" };
  return decideSiteRoute(req, site, platformDomain);
}

const NOINDEX = { headers: { "x-robots-tag": "noindex, nofollow" } };
const PREVIEW_HEADERS = { headers: { "x-robots-tag": "noindex, nofollow", "cache-control": "private, no-store" } };

/**
 * Unknown /posts|classes|resources/{slug}: rewrite to the site's own 404 now, while the status
 * can still be 404. If the slug lookup fails, let the page decide (it 404s with noindex).
 */
async function checkDetail(decision: SiteRouteDecision, site: SiteHostRecord | null | typeof LOOKUP_FAILED, pathname: string): Promise<SiteRouteDecision> {
  if (decision.action !== "rewrite" || !site || site === LOOKUP_FAILED) return decision;
  const detail = matchDetailPath(pathname);
  if (!detail) return decision;
  try {
    if (await hasDetailSlug(site.slug, detail.kind, detail.slug)) return decision;
  } catch (error) {
    await reportError(error, { source: "proxy.slugLookup" });
    return decision;
  }
  return { action: "rewrite", pathname: siteNotFoundPath(decision.pathname), notFound: true };
}

function respond(url: URL, decision: SiteRouteDecision, opts: { noindex?: boolean; privateNoStore?: boolean } = {}): Response {
  switch (decision.action) {
    case "rewrite":
      url.pathname = decision.pathname;
      if (opts.privateNoStore) return NextResponse.rewrite(url, PREVIEW_HEADERS);
      return NextResponse.rewrite(url, opts.noindex || decision.notFound ? NOINDEX : undefined);
    case "redirect":
      return NextResponse.redirect(decision.location, decision.status);
    case "unavailable":
      return unavailableResponse();
    case "not-found":
      // No route matches: Next renders the branded global 404 (app/global-not-found.tsx).
      url.pathname = "/_unknown-host";
      return NextResponse.rewrite(url, NOINDEX);
  }
}

export const config = {
  matcher: [
    // Everything except API routes, uploaded media (dev storage), Next internals and static files.
    "/((?!api/|media/|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)",
  ],
};
