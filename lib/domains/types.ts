import type { DomainStatus } from "@/lib/generated/prisma/enums";

/**
 * Custom domains (docs/architecture.md §1b). A provider adds the domain wherever traffic is
 * served and reports what DNS the teacher must set; lib/domains/service.ts stores the outcome on
 * Site.{customDomain, domainStatus}. The proxy serves a custom domain only once it is VERIFIED.
 */

export type DnsRecord = {
  type: "A" | "CNAME" | "TXT";
  /** Name relative to the zone, as most registrars ask for it: "@", "www", "_vercel". */
  name: string;
  /** Fully qualified name, for registrars that want it. */
  host: string;
  value: string;
  /** routing: sends visitors to us. ownership: proves the teacher controls the domain. */
  purpose: "routing" | "ownership";
};

export type DomainCheck = {
  /** The teacher has proved control of the domain (or the provider doesn't need proof). */
  ownershipVerified: boolean;
  /** DNS points at us. null when this deployment has no routing target to check against. */
  routingConfigured: boolean | null;
  /** The records to show the teacher, whether or not they are already in place. */
  records: DnsRecord[];
};

export type DomainProviderErrorCode = "in-use" | "forbidden" | "invalid" | "unavailable";

export class DomainProviderError extends Error {
  constructor(
    readonly code: DomainProviderErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DomainProviderError";
  }
}

export interface DomainProvider {
  readonly id: "vercel" | "dns";
  /** Register the domain (and its www/apex twin) for this site, then check it. */
  add(domain: string, siteId: string): Promise<DomainCheck>;
  check(domain: string, siteId: string): Promise<DomainCheck>;
  /** Stop serving the domain. Removing one that is already gone is not an error. */
  remove(domain: string): Promise<void>;
}

/** VERIFIED once ownership is proven and DNS points at us (when that can be checked). */
export function statusFromCheck(check: DomainCheck): DomainStatus {
  return check.ownershipVerified && check.routingConfigured !== false ? "VERIFIED" : "PENDING";
}
