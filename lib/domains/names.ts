import { isDomainName } from "@/lib/tenancy/host";

/**
 * Domain-name helpers for custom domains. Pure, unit-tested; no public-suffix dependency.
 *
 * A teacher's domain is usually "kavindumaths.lk", "www.kavindumaths.lk" or a subdomain such as
 * "maths.kavindu.com". Sri Lankan second-level registrations ("kavindu.edu.lk") are common, so
 * the registrable domain is computed with a small list of multi-label suffixes. The Vercel
 * provider uses the apex Vercel reports instead when it has one.
 */

const MULTI_LABEL_SUFFIXES = new Set([
  // .lk second-level domains
  "ac.lk", "assn.lk", "com.lk", "edu.lk", "gov.lk", "grp.lk", "hotel.lk", "int.lk", "ltd.lk",
  "net.lk", "ngo.lk", "org.lk", "sch.lk", "soc.lk", "web.lk",
  // a few common elsewhere (teachers abroad, diaspora classes)
  "co.uk", "org.uk", "ac.uk", "com.au", "net.au", "org.au", "edu.au", "co.nz", "co.in", "net.in",
  "org.in", "com.sg", "edu.sg", "com.my", "co.jp", "com.qa", "com.sa", "co.za",
]);

/**
 * Turn what a teacher types ("https://WWW.Kavindu.lk/", "kavindu.lk:443") into a bare, lowercase,
 * punycoded host name, or null when it isn't one.
 */
export function normalizeDomainInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  let host: string;
  try {
    host = new URL(withScheme).hostname; // lowercases and converts Unicode names to punycode
  } catch {
    return null;
  }
  host = host.replace(/\.$/, "");
  return isDomainName(host) ? host : null;
}

/** "maths.kavindu.edu.lk" -> "kavindu.edu.lk"; "kavindu.lk" -> "kavindu.lk". */
export function registrableDomain(domain: string): string {
  const labels = domain.split(".");
  if (labels.length <= 2) return domain;
  const lastTwo = labels.slice(-2).join(".");
  const keep = MULTI_LABEL_SUFFIXES.has(lastTwo) ? 3 : 2;
  return labels.slice(-Math.min(keep, labels.length)).join(".");
}

export function isApexDomain(domain: string, apexName?: string | null): boolean {
  return domain === (apexName ?? registrableDomain(domain));
}

/**
 * The www/apex twin a visitor may also type: "kavindu.lk" <-> "www.kavindu.lk". Null for other
 * subdomains ("maths.kavindu.lk" has no twin).
 */
export function alternateDomain(domain: string): string | null {
  const apex = registrableDomain(domain);
  if (domain === apex) return `www.${apex}`;
  if (domain === `www.${apex}`) return apex;
  return null;
}

/** Name of a DNS record relative to its zone: "@" for the apex, "www", "maths", "_tutorsites.maths". */
export function relativeRecordName(fqdn: string, apex: string): string {
  if (fqdn === apex) return "@";
  return fqdn.endsWith(`.${apex}`) ? fqdn.slice(0, -(apex.length + 1)) : fqdn;
}
