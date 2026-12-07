/**
 * Which requests count as a page view (pure, unit-tested). Counted in the proxy, so public pages
 * stay free of analytics JS and cookies. A view is a GET of a page (not a file, image, share image
 * or prefetch) by something that isn't a known bot or link-preview fetcher. Client-side
 * navigations inside the site (RSC requests) count; prefetches don't.
 */
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|lighthouse|headless|pagespeed|curl|wget|python|node-fetch|undici|^node$|axios|go-http/i;
const NOT_A_PAGE = /^\/(?:_next|api|media)(?:\/|$)|\/og$|\.[a-z0-9]{2,5}$/i;
const MAX_PATH = 200;

export function countablePageView(method: string, pathname: string, headers: Headers): string | null {
  if (method !== "GET") return null;
  if (NOT_A_PAGE.test(pathname) || pathname.length > MAX_PATH) return null;
  if (headers.has("next-router-prefetch") || /prefetch/i.test(headers.get("purpose") ?? "") || /prefetch/i.test(headers.get("sec-purpose") ?? "")) return null;
  const ua = headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return null;
  const dest = headers.get("sec-fetch-dest");
  const isDocument = dest === "document" || (dest === null && (headers.get("accept") ?? "").includes("text/html"));
  if (!isDocument && !headers.has("rsc")) return null;
  return pathname === "" ? "/" : pathname.replace(/\/+$/, "") || "/";
}

/** The Sri Lanka calendar day (UTC+05:30, no DST) as yyyy-mm-dd. */
export function colomboDay(now: Date): string {
  return new Date(now.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}
