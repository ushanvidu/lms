import { env } from "@/lib/env";
import { resolveSiteByDomain, resolveSiteBySlug } from "@/lib/tenancy/resolve";
import { tlsAllowed } from "@/lib/tenancy/tls";

/**
 * Caddy's on-demand TLS check (VPS hosting only, DOMAIN_DRIVER=dns): 200 = issue a certificate
 * for ?domain=, 404 = don't. Answers only to calls made on the machine itself (Host 127.0.0.1 or
 * localhost), so the list of customer domains isn't public. On Vercel it always answers 404.
 */
export async function GET(request: Request) {
  const e = env();
  const host = (request.headers.get("host") ?? "").split(":")[0];
  const local = host === "127.0.0.1" || host === "localhost" || host === "[::1]";
  const domain = new URL(request.url).searchParams.get("domain");
  if (e.DOMAIN_DRIVER !== "dns" || !local || !domain) return new Response(null, { status: 404 });
  const ok = await tlsAllowed(domain, e.PLATFORM_DOMAIN, { bySlug: resolveSiteBySlug, byDomain: resolveSiteByDomain });
  return new Response(null, { status: ok ? 200 : 404, headers: { "cache-control": "no-store" } });
}
