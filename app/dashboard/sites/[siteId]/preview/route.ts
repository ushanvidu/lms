import { ANY_SITE_ROLE, siteAccess } from "@/lib/auth/access";
import { forSite } from "@/lib/db/tenant";
import { previewEntryUrlFor } from "@/lib/dashboard/preview";

/**
 * app.PLATFORM_DOMAIN/sites/{siteId}/preview?path=/ -> 302 to a fresh preview entry URL on the
 * site's subdomain. The dashboard iframe and "Open preview" link point here, so they never hold an
 * expired entry token: every load mints a new one after checking the signed-in member's access.
 */
export async function GET(request: Request, { params }: RouteContext<"/dashboard/sites/[siteId]/preview">) {
  const { siteId } = await params;
  const noStore = { "cache-control": "no-store", "x-robots-tag": "noindex" };
  if (!/^[a-z0-9]{8,64}$/i.test(siteId) || !(await siteAccess(siteId, ANY_SITE_ROLE))) {
    return new Response("Sign in to the dashboard to preview this site.", { status: 404, headers: { ...noStore, "content-type": "text/plain; charset=utf-8" } });
  }
  const site = await forSite(siteId).site.findUnique({ where: { id: siteId }, select: { slug: true } });
  if (!site) return new Response("Not found", { status: 404, headers: noStore });
  const path = new URL(request.url).searchParams.get("path") ?? "/";
  return new Response(null, { status: 302, headers: { ...noStore, location: previewEntryUrlFor(siteId, site.slug, path) } });
}
