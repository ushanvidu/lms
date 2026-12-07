import { loadSiteContext } from "@/lib/content/site-context";
import { siteTag } from "@/lib/content/queries";
import { cachedOgImage, ogImageResponse } from "@/lib/og/cached";
import { siteCard } from "@/lib/og/model";
import { shareImageUrl } from "@/lib/seo/metadata";
import { notFoundText } from "@/lib/seo/responses";

/** The site's share image (og:image of the home, class and resource pages), per language. */
export async function GET(request: Request, { params }: RouteContext<"/sites/[site]/[locale]/og">) {
  const { site, locale } = await params;
  const ctx = await loadSiteContext(site, locale);
  if (!ctx || ctx.localeNotFound) return notFoundText();
  const bytes = await cachedOgImage(siteCard(ctx), [siteTag(ctx.site.id)]);
  return ogImageResponse(bytes, request, shareImageUrl(ctx, { kind: "home" }));
}
