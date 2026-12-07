/**
 * Responses for the per-host text files. Five minutes in browsers and CDNs: a publish shows up
 * quickly without every crawler hit reaching the server (the data underneath is cached anyway).
 */
const CACHE = "public, max-age=300, s-maxage=300";

export function textFile(body: string, contentType: string, init: { status?: number; noindex?: boolean } = {}): Response {
  return new Response(body, {
    status: init.status ?? 200,
    headers: {
      "content-type": `${contentType}; charset=utf-8`,
      "cache-control": init.status && init.status >= 400 ? "no-store" : CACHE,
      // A sitemap or llms.txt is not a page to rank; robots.txt is never indexed anyway.
      "x-robots-tag": "noindex",
    },
  });
}

export const notFoundText = () => textFile("Not found\n", "text/plain", { status: 404 });
