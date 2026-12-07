import type { DomainStatus, SiteStatus } from "@/lib/generated/prisma/enums";
import { platformOrigins, platformProtocol } from "@/lib/env";
import { encodeSiteParam, sitePath } from "@/lib/tenancy/host";

/**
 * What the proxy does with a teacher-site request (docs/architecture.md §1). Pure: the proxy
 * resolves the site, this decides, and unit tests cover every branch.
 *
 *   unknown site                         -> not-found (branded platform 404)
 *   SUSPENDED                            -> unavailable (neutral 503 page, noindex)
 *   DRAFT or never published             -> not-found
 *   subdomain, custom domain VERIFIED    -> 301 to the custom domain (canonical)
 *   custom domain, www/apex twin         -> 301 to the domain the teacher registered
 *   custom domain not VERIFIED           -> not-found
 *   /s/{slug} where the fallback is off  -> 308 to the canonical origin
 *   dashboard preview on the subdomain   -> rewrite, whatever the status (draft content)
 *   otherwise                            -> rewrite to /sites/{param}/{locale}/...
 */

export type SiteHostRecord = {
  slug: string;
  status: SiteStatus;
  published: boolean;
  customDomain: string | null;
  domainStatus: DomainStatus;
};

export type SiteRouteDecision =
  /** notFound: the rewrite renders the site's own 404 page (proxy.ts, unknown detail slugs). */
  | { action: "rewrite"; pathname: string; notFound?: boolean }
  | { action: "redirect"; location: string; status: 301 | 308 }
  | { action: "unavailable" }
  | { action: "not-found" };

export type SiteRequest = {
  /** How the request named the site. */
  via: "subdomain" | "custom" | "path";
  /** Normalised request host without port (custom domains only; used for the www/apex twin). */
  host: string;
  /** Path inside the site, e.g. "/si/posts/x" (for the path fallback: after /s/{slug}). */
  pathname: string;
  search: string;
  method: string;
  /** Only for via "path": serve the fallback (preview, dev) or redirect to the canonical origin. */
  pathFallbackEnabled?: boolean;
  /**
   * The request carries a valid dashboard preview session for this site (lib/preview/token.ts).
   * Only honoured on the subdomain: drafts, unpublished and suspended sites are served there, and
   * there is no redirect to the custom domain (the preview cookie belongs to the subdomain).
   */
  preview?: boolean;
};

/** The custom domain is live only once it is VERIFIED. */
export function canonicalCustomDomain(site: Pick<SiteHostRecord, "customDomain" | "domainStatus">): string | null {
  return site.customDomain && site.domainStatus === "VERIFIED" ? site.customDomain : null;
}

/** https://{domain} in production; in dev (http platform) http://{domain}:{platform port}. */
export function customDomainOrigin(domain: string, platformDomain: string): string {
  const protocol = platformProtocol(platformDomain);
  const port = protocol === "http" ? (/:\d+$/.exec(platformDomain)?.[0] ?? "") : "";
  return `${protocol}://${domain}${port}`;
}

/** Where a site lives: its verified custom domain, else its subdomain. */
export function canonicalSiteOrigin(site: Pick<SiteHostRecord, "slug" | "customDomain" | "domainStatus">, platformDomain: string): string {
  const custom = canonicalCustomDomain(site);
  return custom ? customDomainOrigin(custom, platformDomain) : platformOrigins(platformDomain).site(site.slug);
}

export function decideSiteRoute(req: SiteRequest, site: SiteHostRecord | null, platformDomain: string): SiteRouteDecision {
  if (!site) return { action: "not-found" };
  if (req.preview && req.via === "subdomain") return { action: "rewrite", pathname: sitePath(encodeSiteParam(site.slug, false), req.pathname) };
  if (site.status === "SUSPENDED") return { action: "unavailable" };
  if (site.status !== "ACTIVE" || !site.published) return { action: "not-found" };

  // GET/HEAD move permanently with 301; anything else keeps its method and body with 308.
  const status = req.method === "GET" || req.method === "HEAD" ? 301 : 308;
  const target = `${req.pathname === "/" ? "/" : req.pathname}${req.search}`;
  const custom = canonicalCustomDomain(site);

  switch (req.via) {
    case "subdomain":
      if (custom) return { action: "redirect", location: `${customDomainOrigin(custom, platformDomain)}${target}`, status };
      break;
    case "custom":
      if (!custom) return { action: "not-found" };
      if (req.host !== custom) return { action: "redirect", location: `${customDomainOrigin(custom, platformDomain)}${target}`, status };
      break;
    case "path":
      if (!req.pathFallbackEnabled) return { action: "redirect", location: `${canonicalSiteOrigin(site, platformDomain)}${target}`, status: 308 };
      break;
  }
  return { action: "rewrite", pathname: sitePath(encodeSiteParam(site.slug, req.via === "path"), req.pathname) };
}

// ---------------------------------------------------------------- proxy host cache (resolve.ts)

const HIT_TTL_MS = 30_000;
const MISS_TTL_MS = 10_000;
const UNSERVED_TTL_MS = 3_000;

/** How long the proxy may reuse a host lookup: served sites 30 s, unknown hosts 10 s, draft or unpublished sites 3 s. */
export function hostCacheTtl(record: SiteHostRecord | null): number {
  if (!record) return MISS_TTL_MS;
  return record.published && record.status !== "DRAFT" ? HIT_TTL_MS : UNSERVED_TTL_MS;
}
