/**
 * Host classification and site paths. Pure: no I/O, so it runs in proxy.ts and in unit tests.
 *
 *   PLATFORM_DOMAIN              -> platform (marketing, signup, /s/{slug} fallback outside production)
 *   app.PLATFORM_DOMAIN          -> app (dashboard, super-admin)
 *   {slug}.PLATFORM_DOMAIN       -> site by subdomain
 *   www.PLATFORM_DOMAIN          -> redirect to the platform domain
 *   *.vercel.app (preview)       -> preview: marketing + the /s/{slug} path fallback
 *   anything else                -> site by custom domain (lib/tenancy/resolve.ts)
 */

export type HostKind =
  | { kind: "platform" }
  | { kind: "app" }
  | { kind: "www" }
  | { kind: "preview" }
  | { kind: "subdomain"; slug: string }
  | { kind: "custom"; domain: string }
  | { kind: "invalid" };

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** Host suffixes of preview deployments. They can never be a teacher's custom domain. */
export const PREVIEW_HOST_SUFFIXES = [".vercel.app"] as const;

/** Lowercase, drop a trailing dot, and drop the port unless the platform domain itself has one. */
export function normalizeHost(rawHost: string | null | undefined): string {
  return (rawHost ?? "").trim().toLowerCase().replace(/\.$/, "").replace(/\.(:\d+)$/, "$1");
}

export function classifyHost(
  rawHost: string | null | undefined,
  platformDomain: string,
  previewSuffixes: readonly string[] = PREVIEW_HOST_SUFFIXES,
): HostKind {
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
  if (previewSuffixes.some((s) => domain.endsWith(s) && domain.length > s.length)) return { kind: "preview" };
  if (isDomainName(domain)) return { kind: "custom", domain };
  return { kind: "invalid" };
}

/** A fully qualified name of two or more DNS labels, at most 253 characters, with a non-numeric TLD. */
export function isDomainName(domain: string): boolean {
  const labels = domain.split(".");
  return domain.length <= 253 && labels.length >= 2 && labels.every((l) => LABEL.test(l)) && !/^\d+$/.test(labels[labels.length - 1]);
}

// ---------------------------------------------------------------- site paths

/**
 * Path fallback (D9): a site served under /s/{slug}/... on preview deployments and plain
 * localhost. Its pages need that prefix on every internal link, so the [site] route param
 * carries it: "kavindu-maths" on a subdomain or custom domain, "~kavindu-maths" under the
 * fallback. Slugs never contain "~" (lib/validation/common.ts slugSchema).
 */
export const PATH_FALLBACK_PREFIX = "/s";
const FALLBACK_MARK = "~";

export type SiteParam = { slug: string; basePath: string };

export function encodeSiteParam(slug: string, viaPathFallback: boolean): string {
  return viaPathFallback ? `${FALLBACK_MARK}${slug}` : slug;
}

export function parseSiteParam(param: string): SiteParam {
  const decoded = safeDecode(param);
  if (decoded.startsWith(FALLBACK_MARK)) {
    const slug = decoded.slice(FALLBACK_MARK.length);
    return { slug, basePath: `${PATH_FALLBACK_PREFIX}/${slug}` };
  }
  return { slug: decoded, basePath: "" };
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** "/s/{slug}/rest" -> { slug, rest: "/rest" }; anything else -> null. */
export function matchPathFallback(pathname: string): { slug: string; rest: string } | null {
  const m = /^\/s\/([a-z0-9-]+)(\/.*)?$/.exec(pathname);
  return m ? { slug: m[1], rest: m[2] ?? "/" } : null;
}

/** Prefix an internal site path with the site's base path ("" except under the path fallback). */
export function withBasePath(basePath: string, path: string): string {
  if (!basePath) return path;
  return path === "/" ? basePath : `${basePath}${path}`;
}

/**
 * Internal path for a teacher-site request: /sites/{param}/{locale}/rest. A leading en/si/ta
 * segment is the locale; anything else is the site's default locale ("default"), which the page
 * resolves (lib/content/site-context.ts). Pure, unit-tested.
 */
export function sitePath(siteParam: string, pathname: string): string {
  const [, first = "", ...rest] = pathname.split("/");
  const isLocale = first === "en" || first === "si" || first === "ta";
  const locale = isLocale ? first : "default";
  const tail = (isLocale ? rest : [first, ...rest]).filter((part, i, all) => part !== "" || i < all.length - 1).join("/");
  return `/sites/${siteParam}/${locale}${tail ? `/${tail}` : ""}`;
}
