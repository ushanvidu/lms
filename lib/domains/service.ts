import { findDomainOwner, findSiteDomain, setSiteDomain } from "@/lib/db/platform";
import { writeAudit } from "@/lib/db/site-content";
import { domainProvider } from "@/lib/domains";
import { alternateDomain } from "@/lib/domains/names";
import { DomainProviderError, statusFromCheck, type DnsRecord, type DomainCheck } from "@/lib/domains/types";
import type { DomainStatus } from "@/lib/generated/prisma/enums";
import { PLANS } from "@/lib/plans";
import { forgetSiteHost } from "@/lib/tenancy/resolve";

/**
 * Custom-domain workflow: connect -> (teacher adds DNS records) -> check -> VERIFIED -> the proxy
 * serves the domain and 301s the subdomain to it. Callers (Server Actions) check access first and
 * invalidate the site's cache tag afterwards.
 */

export type DomainView = {
  siteId: string;
  slug: string;
  allowed: boolean;
  domain: string | null;
  status: DomainStatus;
  records: DnsRecord[];
  routingConfigured: boolean | null;
  ownershipVerified: boolean;
  checkedAt: Date | null;
  verifiedAt: Date | null;
  problem: string | null;
};

export class DomainActionError extends Error {}

type Actor = { userId: string; impersonatorId: string | null };

async function loadSite(siteId: string) {
  const site = await findSiteDomain(siteId);
  if (!site) throw new DomainActionError("Site not found");
  return site;
}

/** Record a check result: VERIFIED/PENDING, timestamps, proxy cache. */
async function store(site: Awaited<ReturnType<typeof loadSite>>, domain: string, check: DomainCheck) {
  const status = statusFromCheck(check);
  const now = new Date();
  await setSiteDomain(site.id, {
    customDomain: domain,
    domainStatus: status,
    domainCheckedAt: now,
    domainVerifiedAt: status === "VERIFIED" ? (site.domainStatus === "VERIFIED" && site.domainVerifiedAt ? site.domainVerifiedAt : now) : null,
  });
  forgetSiteHost({ slug: site.slug, customDomain: domain });
  return status;
}

export async function connectDomain(siteId: string, domain: string, actor: Actor): Promise<DomainStatus> {
  const site = await loadSite(siteId);
  if (!PLANS[site.plan].customDomain) throw new DomainActionError("Custom domains are part of the Pro plan.");
  if (site.customDomain) throw new DomainActionError(`Remove ${site.customDomain} before connecting another domain.`);
  const twin = alternateDomain(domain);
  if (await findDomainOwner(twin ? [domain, twin] : [domain], siteId)) {
    throw new DomainActionError("This domain is already connected to another TutorSites website.");
  }

  let check: DomainCheck;
  try {
    check = await domainProvider().add(domain, siteId);
  } catch (error) {
    if (error instanceof DomainProviderError) throw new DomainActionError(error.message);
    throw error;
  }
  // The unique index on Site.customDomain settles a race between two sites.
  const status = await store(site, domain, check);
  await writeAudit(siteId, { actorId: actor.userId, impersonatorId: actor.impersonatorId, action: "domain.connect", entity: "Site", entityId: siteId, diff: { domain, status } });
  return status;
}

export async function refreshDomain(siteId: string, actor: Actor | null): Promise<DomainStatus> {
  const site = await loadSite(siteId);
  if (!site.customDomain) return "NONE";
  let check: DomainCheck;
  try {
    check = await domainProvider().check(site.customDomain, siteId);
  } catch (error) {
    if (error instanceof DomainProviderError) throw new DomainActionError(error.message);
    throw error;
  }
  const before = site.domainStatus;
  const status = await store(site, site.customDomain, check);
  if (status !== before) {
    await writeAudit(siteId, { actorId: actor?.userId ?? null, impersonatorId: actor?.impersonatorId ?? null, action: "domain.status", entity: "Site", entityId: siteId, diff: { domain: site.customDomain, from: before, to: status } });
  }
  return status;
}

export async function disconnectDomain(siteId: string, actor: Actor): Promise<void> {
  const site = await loadSite(siteId);
  if (!site.customDomain) return;
  try {
    await domainProvider().remove(site.customDomain);
  } catch (error) {
    if (error instanceof DomainProviderError) throw new DomainActionError(error.message);
    throw error;
  }
  await setSiteDomain(siteId, { customDomain: null, domainStatus: "NONE", domainVerifiedAt: null, domainCheckedAt: null });
  forgetSiteHost({ slug: site.slug, customDomain: site.customDomain });
  await writeAudit(siteId, { actorId: actor.userId, impersonatorId: actor.impersonatorId, action: "domain.disconnect", entity: "Site", entityId: siteId, diff: { domain: site.customDomain } });
}

/** Everything the dashboard's domain page shows, with a live check when a domain is connected. */
export async function domainView(siteId: string): Promise<DomainView> {
  const site = await loadSite(siteId);
  const view: DomainView = {
    siteId,
    slug: site.slug,
    allowed: PLANS[site.plan].customDomain,
    domain: site.customDomain,
    status: site.domainStatus,
    records: [],
    routingConfigured: null,
    ownershipVerified: false,
    checkedAt: site.domainCheckedAt,
    verifiedAt: site.domainVerifiedAt,
    problem: null,
  };
  if (!site.customDomain) return view;
  try {
    const check = await domainProvider().check(site.customDomain, siteId);
    return { ...view, records: check.records, routingConfigured: check.routingConfigured, ownershipVerified: check.ownershipVerified };
  } catch (error) {
    return { ...view, problem: error instanceof Error ? error.message : "Couldn't check the domain right now." };
  }
}
