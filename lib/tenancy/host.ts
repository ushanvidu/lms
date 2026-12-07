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
/** Per-host files at the site root, served by app/sites/[site]/{file}/route.ts. */
export const SITE_ROOT_FILES = ["robots.txt", "sitemap.xml", "llms.txt"] as const;

export type DetailKind = "classes" | "posts" | "resources";

/**
 * "/si/posts/exam-tips" -> { kind: "posts", slug: "exam-tips" }; also the post share image
 * ("/posts/{slug}/og"). Anything else -> null. Used by proxy.ts to 404 unknown slugs.
 */
export function matchDetailPath(pathname: string): { kind: DetailKind; slug: string; locale: string | null } | null {
  const m = /^(?:\/(en|si|ta))?\/(classes|posts|resources)\/([^/]+)(\/og)?\/?$/.exec(pathname);
  if (!m) return null;
  const [, locale = null, kind, rawSlug, og] = m;
  if (og && kind !== "posts") return null;
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    return null;
  }
  return { kind: kind as DetailKind, slug, locale };
}

/**
 * The internal path that renders a site's own 404 for a rewritten page path:
 * "/sites/x/si/posts/nope" -> "/sites/x/si/__not-found" (the [...rest] catch-all, which 404s
 * before anything streams, so the status is a real 404).
 */
export function siteNotFoundPath(rewrittenPath: string): string {
  const [, root, site, locale] = rewrittenPath.split("/");
  return `/${root}/${site}/${locale}/__not-found`;
}

export function sitePath(siteParam: string, pathname: string): string {
  const file = SITE_ROOT_FILES.find((f) => pathname === `/${f}`);
  if (file) return `/sites/${siteParam}/${file}`;
  const [, first = "", ...rest] = pathname.split("/");
  const isLocale = first === "en" || first === "si" || first === "ta";
  const locale = isLocale ? first : "default";
  const tail = (isLocale ? rest : [first, ...rest]).filter((part, i, all) => part !== "" || i < all.length - 1).join("/");
  return `/sites/${siteParam}/${locale}${tail ? `/${tail}` : ""}`;
}
