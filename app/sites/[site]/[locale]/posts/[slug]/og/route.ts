import { loadSiteContext } from "@/lib/content/site-context";
import { getLivePost, postsTag, siteTag } from "@/lib/content/queries";
import { cachedOgImage, ogImageResponse } from "@/lib/og/cached";
import { postCard } from "@/lib/og/model";
import { shareImageUrl } from "@/lib/seo/metadata";
import { notFoundText } from "@/lib/seo/responses";

/** A post's share image: its title and cover in the site's theme. */
export async function GET(request: Request, { params }: RouteContext<"/sites/[site]/[locale]/posts/[slug]/og">) {
  const { site, locale, slug } = await params;
  const ctx = await loadSiteContext(site, locale);
  const post = ctx && !ctx.localeNotFound ? await getLivePost(ctx.site.id, slug) : null;
  if (!ctx || !post) return notFoundText();
  const bytes = await cachedOgImage(postCard(ctx, post), [siteTag(ctx.site.id), postsTag(ctx.site.id)]);
  return ogImageResponse(bytes, request, shareImageUrl(ctx, { kind: "post", post }));
}
