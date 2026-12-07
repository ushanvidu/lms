import { loadSiteContext, DEFAULT_LOCALE_PARAM } from "@/lib/content/site-context";
import { getLivePosts } from "@/lib/content/queries";
import { siteLlmsTxt } from "@/lib/seo/files";
import { notFoundText, textFile } from "@/lib/seo/responses";

/** {site}/llms.txt: the teacher, subjects, classes and contact in Markdown, for AI assistants. */
export async function GET(_request: Request, { params }: RouteContext<"/sites/[site]/llms.txt">) {
  const ctx = await loadSiteContext((await params).site, DEFAULT_LOCALE_PARAM);
  if (!ctx) return notFoundText();
  const posts = ctx.sections.includes("POSTS") ? await getLivePosts(ctx.site.id, 10) : [];
  return textFile(siteLlmsTxt(ctx, posts), "text/markdown");
}
