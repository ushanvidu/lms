import { NextResponse, type NextRequest } from "next/server";
import { classifyHost } from "@/lib/tenancy/host";
import { devPagesEnabled, env, platformOrigins } from "@/lib/env";

/**
 * Host-based routing (docs/architecture.md §1).
 *
 * Phase 1 routes the platform and dashboard hosts. Teacher sites are rewritten to
 * /sites/{slug}/... which renders in phase 3; custom-domain lookup, canonical redirects and
 * suspended sites arrive in phase 4.
 */
export function proxy(request: NextRequest) {
  const e = env();
  const { PLATFORM_DOMAIN } = e;
  const host = classifyHost(request.headers.get("host"), PLATFORM_DOMAIN);
  const url = request.nextUrl.clone();
  const path = url.pathname === "/" ? "" : url.pathname;

  switch (host.kind) {
    case "platform":
      // Internal tools (/dev/themes) live outside the three product roots.
      if ((url.pathname === "/dev" || url.pathname.startsWith("/dev/")) && devPagesEnabled(e)) return NextResponse.next();
      url.pathname = `/platform${path}`;
      return NextResponse.rewrite(url);
    case "app":
      url.pathname = `/dashboard${path}`;
      return NextResponse.rewrite(url);
    case "www":
      return NextResponse.redirect(new URL(`${url.pathname}${url.search}`, platformOrigins(PLATFORM_DOMAIN).marketing), 308);
    case "subdomain":
      url.pathname = `/sites/${host.slug}${path}`;
      return NextResponse.rewrite(url);
    case "custom": // phase 4: resolve verified custom domains
    case "invalid":
      url.pathname = "/_unknown-host";
      return NextResponse.rewrite(url);
  }
}

export const config = {
  matcher: [
    // Everything except API routes, Next internals and static files in /public.
    "/((?!api/|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)",
  ],
};
