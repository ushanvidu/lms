/**
 * Security headers (phase 8). Pure: proxy.ts adds them to every page response it makes, so the
 * policy can depend on the host (teacher site, dashboard or platform). Paths the proxy skips
 * (/api, /media, /_next) get the baseline from next.config.ts.
 *
 * Why the CSP allows inline scripts: public pages are prerendered and cached (Cache Components,
 * D7), and a nonce needs a fresh render per request. Next's inline flight data needs
 * 'unsafe-inline', so XSS protection rests on rendering: React escapes text, rich text is walked
 * from validated JSON with whitelisted links (lib/rich-text), and JSON-LD is serialised with `<`
 * escaped. The CSP still blocks foreign script hosts, plugins, <base> hijacking, foreign form
 * targets and framing, and keeps images and frames to the hosts we use. See D56.
 */

export type Surface = "site" | "dashboard" | "platform";

export type SecurityOptions = {
  platformDomain: string;
  /** next dev: React needs eval for its error overlay. */
  dev: boolean;
  /** Served over https (never for *.localhost): enables HSTS and upgrade-insecure-requests. */
  https: boolean;
  /** Public origin of uploaded files in production (R2_PUBLIC_URL). */
  assetOrigin?: string;
  /** Cloudflare Turnstile is configured (public forms load its script and frame). */
  turnstile: boolean;
  /** The request came in on a teacher's own domain (HSTS without includeSubDomains). */
  customDomain?: boolean;
};

const TURNSTILE = "https://challenges.cloudflare.com";
const YOUTUBE_FRAME = "https://www.youtube-nocookie.com";
const YOUTUBE_THUMBS = "https://i.ytimg.com";

function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function contentSecurityPolicy(surface: Surface, o: SecurityOptions): string {
  const protocol = o.https ? "https" : "http";
  const app = `${protocol}://app.${o.platformDomain}`;
  const assets = originOf(o.assetOrigin);
  const scripts = ["'self'", "'unsafe-inline'", ...(o.dev ? ["'unsafe-eval'"] : [])];
  const images = ["'self'", "data:", "blob:", YOUTUBE_THUMBS, ...(assets ? [assets] : [])];
  const frames: string[] = [];
  let ancestors: string;

  if (surface === "site") {
    if (o.turnstile) scripts.push(TURNSTILE);
    frames.push(YOUTUBE_FRAME, ...(o.turnstile ? [TURNSTILE] : []));
    // The dashboard shows the draft site in an iframe (live preview, D39).
    ancestors = `'self' ${app}`;
  } else {
    // Dashboard live preview: {slug}.PLATFORM_DOMAIN in an iframe.
    if (surface === "dashboard") frames.push(`${protocol}://*.${o.platformDomain}`);
    ancestors = "'none'";
  }

  const directives = [
    "default-src 'self'",
    `script-src ${scripts.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${images.join(" ")}`,
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'self'",
    `frame-src ${frames.length ? frames.join(" ") : "'none'"}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    `frame-ancestors ${ancestors}`,
    ...(o.https ? ["upgrade-insecure-requests"] : []),
  ];
  return directives.join("; ");
}

/** Headers for every response on every host, also set by next.config.ts for /api, /media, /_next. */
export const BASELINE_HEADERS: Readonly<Record<string, string>> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  // Nothing on our pages uses these; YouTube's player gets autoplay/fullscreen through `allow`.
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), browsing-topics=()",
};

export function securityHeaders(surface: Surface, o: SecurityOptions): Record<string, string> {
  const headers: Record<string, string> = {
    ...BASELINE_HEADERS,
    "content-security-policy": contentSecurityPolicy(surface, o),
    "cross-origin-opener-policy": "same-origin",
  };
  if (surface !== "site") headers["x-frame-options"] = "DENY";
  if (o.https && !o.dev) {
    // Our own hosts cover every subdomain; a teacher's domain may have other (http) subdomains.
    headers["strict-transport-security"] = o.customDomain ? "max-age=31536000" : "max-age=63072000; includeSubDomains";
  }
  return headers;
}
