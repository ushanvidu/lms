import { classifyHost, normalizeHost } from "@/lib/tenancy/host";
import type { SiteHostRecord } from "@/lib/tenancy/route";

/**
 * VPS hosting (DEPLOY.md): Caddy issues certificates on demand and first asks us whether a host
 * is ours (`on_demand_tls { ask http://127.0.0.1:3000/api/tls/ask }`). Pure decision: our own
 * hosts, any existing site's subdomain, and custom domains that a site has connected (PENDING
 * too, so the site works the moment DNS points at us; www/apex twins included).
 */
export type TlsLookup = { bySlug: (slug: string) => Promise<SiteHostRecord | null>; byDomain: (domain: string) => Promise<SiteHostRecord | null> };

export async function tlsAllowed(rawDomain: string, platformDomain: string, lookup: TlsLookup): Promise<boolean> {
  const domain = normalizeHost(rawDomain);
  if (!domain || domain.includes(":")) return false;
  const host = classifyHost(domain, platformDomain.split(":")[0]);
  switch (host.kind) {
    case "platform":
    case "app":
    case "www":
      return true;
    case "subdomain":
      return (await lookup.bySlug(host.slug)) !== null;
    case "custom": {
      const site = await lookup.byDomain(domain);
      return site !== null && site.customDomain !== null && (site.domainStatus === "PENDING" || site.domainStatus === "VERIFIED");
    }
    default:
      return false;
  }
}
