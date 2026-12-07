import { createHmac } from "node:crypto";
import { alternateDomain, isApexDomain, registrableDomain, relativeRecordName } from "@/lib/domains/names";
import type { DnsRecord, DomainCheck, DomainProvider } from "@/lib/domains/types";

/**
 * DNS driver: for self-hosting (VPS) and local development. Nothing is registered anywhere; the
 * check looks the records up directly.
 *
 * - Ownership: a TXT record `_tutorsites-challenge.{domain}` = `tutorsites-verify={token}`, where
 *   the token is an HMAC of the site id and domain, so nothing extra is stored.
 * - Routing: when a target is configured (DOMAIN_TARGET_IPV4 / DOMAIN_TARGET_CNAME), the apex
 *   needs an A record and subdomains a CNAME (or an A record when only an IPv4 is set).
 */

export type DnsResolver = {
  resolveTxt(name: string): Promise<string[][]>;
  resolve4(name: string): Promise<string[]>;
  resolveCname(name: string): Promise<string[]>;
};

export type DnsProviderConfig = {
  secret: string;
  targetIpv4?: string;
  targetCname?: string;
  resolver: DnsResolver;
};

export const CHALLENGE_LABEL = "_tutorsites-challenge";

export function ownershipToken(secret: string, siteId: string, domain: string): string {
  return createHmac("sha256", secret).update(`domain-ownership:${siteId}:${domain}`).digest("hex").slice(0, 32);
}

/** The records a teacher must add for `domain` (and its www/apex twin). Pure. */
export function dnsRecordsFor(domain: string, siteId: string, config: Omit<DnsProviderConfig, "resolver">): DnsRecord[] {
  const apex = registrableDomain(domain);
  const records: DnsRecord[] = [];
  for (const host of [domain, alternateDomain(domain)].filter((h): h is string => Boolean(h))) {
    const route = routingRecord(host, apex, config);
    if (route) records.push(route);
  }
  const challengeHost = `${CHALLENGE_LABEL}.${domain}`;
  records.push({
    type: "TXT",
    name: relativeRecordName(challengeHost, apex),
    host: challengeHost,
    value: `tutorsites-verify=${ownershipToken(config.secret, siteId, domain)}`,
    purpose: "ownership",
  });
  return records;
}

function routingRecord(host: string, apex: string, config: Pick<DnsProviderConfig, "targetIpv4" | "targetCname">): DnsRecord | null {
  const name = relativeRecordName(host, apex);
  if (!isApexDomain(host, apex) && config.targetCname) return { type: "CNAME", name, host, value: config.targetCname, purpose: "routing" };
  if (config.targetIpv4) return { type: "A", name, host, value: config.targetIpv4, purpose: "routing" };
  return null;
}

const notFound = (error: unknown) => {
  const code = (error as { code?: string } | null)?.code;
  return code === "ENOTFOUND" || code === "ENODATA" || code === "ESERVFAIL" || code === "NXDOMAIN";
};

async function lookup<T>(fn: () => Promise<T[]>): Promise<T[]> {
  try {
    return await fn();
  } catch (error) {
    if (notFound(error)) return [];
    throw error;
  }
}

export function createDnsProvider(config: DnsProviderConfig): DomainProvider {
  const { resolver } = config;

  async function check(domain: string, siteId: string): Promise<DomainCheck> {
    const records = dnsRecordsFor(domain, siteId, config);
    const results = await Promise.all(
      records.map(async (r) => {
        switch (r.type) {
          case "TXT":
            return (await lookup(() => resolver.resolveTxt(r.host))).some((chunks) => chunks.join("") === r.value);
          case "A":
            return (await lookup(() => resolver.resolve4(r.host))).includes(r.value);
          case "CNAME":
            return (await lookup(() => resolver.resolveCname(r.host))).some((c) => c.replace(/\.$/, "").toLowerCase() === r.value);
        }
      }),
    );
    const ok = (purpose: DnsRecord["purpose"]) => records.every((r, i) => r.purpose !== purpose || results[i]);
    // Only the main domain's routing is required; the www/apex twin is a convenience.
    const mainRouting = records.findIndex((r) => r.purpose === "routing" && r.host === domain);
    return {
      ownershipVerified: ok("ownership"),
      routingConfigured: mainRouting === -1 ? null : results[mainRouting],
      records,
    };
  }

  return {
    id: "dns",
    add: check,
    check,
    async remove() {
      // Nothing registered: removing the Site.customDomain value is enough.
    },
  };
}
