import { loadSiteContext, DEFAULT_LOCALE_PARAM } from "@/lib/content/site-context";
import { robotsTxt, siteRobots } from "@/lib/seo/files";
import { notFoundText, textFile } from "@/lib/seo/responses";

/** {site}/robots.txt (proxy.ts maps /robots.txt of every site host here). */
export async function GET(_request: Request, { params }: RouteContext<"/sites/[site]/robots.txt">) {
  const ctx = await loadSiteContext((await params).site, DEFAULT_LOCALE_PARAM);
  if (!ctx) return notFoundText();
  return textFile(robotsTxt(siteRobots(ctx)), "text/plain");
}
