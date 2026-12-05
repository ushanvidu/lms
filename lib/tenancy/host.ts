/**
 * Host classification. Pure: no I/O, so it runs in proxy.ts and in unit tests.
 *
 *   PLATFORM_DOMAIN              -> platform (marketing, signup)
 *   app.PLATFORM_DOMAIN          -> app (dashboard, super-admin)
 *   {slug}.PLATFORM_DOMAIN       -> site by subdomain
 *   www.PLATFORM_DOMAIN          -> redirect to the platform domain
 *   anything else                -> site by custom domain (resolved against the DB in phase 4)
 */

export type HostKind =
  | { kind: "platform" }
  | { kind: "app" }
  | { kind: "www" }
  | { kind: "subdomain"; slug: string }
  | { kind: "custom"; domain: string }
  | { kind: "invalid" };

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** Lowercase, drop a trailing dot, and drop the port unless the platform domain itself has one. */
export function normalizeHost(rawHost: string | null | undefined): string {
  return (rawHost ?? "").trim().toLowerCase().replace(/\.$/, "").replace(/\.(:\d+)$/, "$1");
}

export function classifyHost(rawHost: string | null | undefined, platformDomain: string): HostKind {
  const host = normalizeHost(rawHost);
  const platform = normalizeHost(platformDomain);
  if (!host) return { kind: "invalid" };

  // Compare ports only when the platform domain carries one (dev: localhost:3000).
  const platformHasPort = platform.includes(":");
  const comparable = platformHasPort ? host : host.replace(/:\d+$/, "");

  if (comparable === platform) return { kind: "platform" };

  const suffix = `.${platform}`;
  if (comparable.endsWith(suffix)) {
    const sub = comparable.slice(0, -suffix.length);
    if (sub === "app") return { kind: "app" };
    if (sub === "www") return { kind: "www" };
    if (!sub.includes(".") && LABEL.test(sub)) return { kind: "subdomain", slug: sub };
    return { kind: "invalid" };
  }

  const domain = comparable.replace(/:\d+$/, "");
  const labels = domain.split(".");
  if (labels.length >= 2 && labels.every((l) => LABEL.test(l))) return { kind: "custom", domain };
  return { kind: "invalid" };
}

/**
 * Internal path for a teacher-site request: /sites/{slug}/{locale}/rest. A leading en/si/ta
 * segment is the locale; anything else is the site's default locale ("default"), which the page
 * resolves (lib/content/site-context.ts). Pure, unit-tested.
 */
export function sitePath(slug: string, pathname: string): string {
  const [, first = "", ...rest] = pathname.split("/");
  const isLocale = first === "en" || first === "si" || first === "ta";
  const locale = isLocale ? first : "default";
  const tail = (isLocale ? rest : [first, ...rest]).filter((part, i, all) => part !== "" || i < all.length - 1).join("/");
  return `/sites/${slug}/${locale}${tail ? `/${tail}` : ""}`;
}
