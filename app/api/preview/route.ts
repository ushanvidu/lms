import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { classifyHost } from "@/lib/tenancy/host";
import { PREVIEW_COOKIE, PREVIEW_SESSION_TTL_S, safePreviewPath, signPreview, verifyPreview } from "@/lib/preview/token";

/**
 * Dashboard preview entry (phase 6). The dashboard iframe opens
 *   {slug}.PLATFORM_DOMAIN/api/preview?token={entry token}&path=/
 * The entry token is short-lived and names the site; it must be used on that site's own
 * subdomain. Then Draft Mode goes on (Next bypasses every cache) and a site-bound session cookie
 * is set for this host only, which lib/content/preview.ts and proxy.ts check on every request.
 *
 * GET because an iframe can only navigate; the token makes it unforgeable and it only affects
 * the browser that holds it. `/api/*` is not rewritten by the proxy, so this runs on any host.
 */
/** Next.js Draft Mode cookie (next/dist/server/api-utils). */
const DRAFT_COOKIE = "__prerender_bypass";

export async function GET(request: Request) {
  const e = env();
  const url = new URL(request.url);
  const claim = verifyPreview(url.searchParams.get("token"), "entry", e.BETTER_AUTH_SECRET);
  const host = classifyHost(request.headers.get("host"), e.PLATFORM_DOMAIN);
  if (!claim || host.kind !== "subdomain" || host.slug !== claim.slug) {
    return new Response("This preview link has expired. Reload the dashboard to get a new one.", {
      status: 401,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
    });
  }

  const draft = await draftMode();
  draft.enable();
  const jar = await cookies();
  // The iframe lives on another host than the dashboard. Browsers treat that as a third-party
  // context whenever the two hosts aren't the same site (always in dev on *.localhost, and with
  // third-party cookies blocked), so both cookies are SameSite=None + Partitioned (CHIPS): stored
  // in a jar keyed by the dashboard and sent only to this host inside it. Next's own Draft Mode
  // cookie is Lax in dev, so it is set again here with the same value.
  const embedded = { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/" } as const;
  const bypass = jar.get(DRAFT_COOKIE)?.value;
  if (bypass) jar.set(DRAFT_COOKIE, bypass, embedded);
  const session = signPreview({ kind: "session", siteId: claim.siteId, slug: claim.slug, exp: Math.floor(Date.now() / 1000) + PREVIEW_SESSION_TTL_S }, e.BETTER_AUTH_SECRET);
  jar.set(PREVIEW_COOKIE, session, { ...embedded, maxAge: PREVIEW_SESSION_TTL_S });
  redirect(safePreviewPath(url.searchParams.get("path")));
}
