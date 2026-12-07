import { promises as dns } from "node:dns";
import { env } from "@/lib/env";
import { createDnsProvider } from "@/lib/domains/dns-provider";
import { createVercelProvider } from "@/lib/domains/vercel-provider";
import type { DomainProvider } from "@/lib/domains/types";

let provider: DomainProvider | undefined;

/** The configured domain provider (DOMAIN_DRIVER). */
export function domainProvider(): DomainProvider {
  if (provider) return provider;
  const e = env();
  provider =
    e.DOMAIN_DRIVER === "vercel"
      ? createVercelProvider({ token: e.DOMAINS_VERCEL_TOKEN!, projectId: e.DOMAINS_VERCEL_PROJECT_ID!, teamId: e.DOMAINS_VERCEL_TEAM_ID })
      : createDnsProvider({ secret: e.BETTER_AUTH_SECRET, targetIpv4: e.DOMAIN_TARGET_IPV4, targetCname: e.DOMAIN_TARGET_CNAME, resolver: dns });
  return provider;
}
