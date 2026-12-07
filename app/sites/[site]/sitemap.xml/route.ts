import { loadSiteContext, DEFAULT_LOCALE_PARAM } from "@/lib/content/site-context";
import { getLivePosts } from "@/lib/content/queries";
import { siteSitemap, sitemapXml } from "@/lib/seo/files";
import { notFoundText, textFile } from "@/lib/seo/responses";

/** Up to this many posts are listed; older ones stay reachable from the site itself. */
const MAX_POSTS = 1000;

/**
 * {site}/sitemap.xml: every page in every language it exists in, with hreflang alternates.
 * Demo sites and the /s/{slug} mirror are noindex, so they get no sitemap.
 */
export async function GET(_request: Request, { params }: RouteContext<"/sites/[site]/sitemap.xml">) {
  const ctx = await loadSiteContext((await params).site, DEFAULT_LOCALE_PARAM);
  if (!ctx || !ctx.indexable) return notFoundText();
  const posts = ctx.sections.includes("POSTS") ? await getLivePosts(ctx.site.id, MAX_POSTS) : [];
  return textFile(sitemapXml(siteSitemap(ctx, posts)), "application/xml");
}
