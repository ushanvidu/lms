import type { Metadata } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import { getLivePost, getPreviewPost, samplePostSlugs, sampleSite } from "@/lib/content/queries";
import { loadSiteContext, SECTION_ANCHOR } from "@/lib/content/site-context";
import { formatDate } from "@/lib/format";
import { RichText } from "@/lib/rich-text/render";
import { SiteShell } from "@/components/site/chrome/site-shell";
import { DetailLayout } from "@/components/site/chrome/detail-layout";
import { Tag } from "@/components/site/ui/tag";
import { JsonLd } from "@/components/site/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { buildJsonLd } from "@/lib/seo/jsonld";

/**
 * The whole page is URL-specific, and the brief wants every word in the server HTML, so a
 * navigation here waits for the server instead of streaming into a generic shell.
 */
export const instant = false;

export async function generateStaticParams({ params }: { params: { site: string } }) {
  const site = await sampleSite(params.site);
  return (await samplePostSlugs(site?.id)).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/sites/[site]/[locale]/posts/[slug]">): Promise<Metadata> {
  const { site, locale, slug } = await params;
  const ctx = await loadSiteContext(site, locale);
  const post = ctx && !ctx.localeNotFound ? await (ctx.preview ? getPreviewPost : getLivePost)(ctx.site.id, slug) : null;
  if (!ctx || !post) return {};
  return buildMetadata(ctx, { kind: "post", post });
}

export default async function PostPage({ params }: PageProps<"/sites/[site]/[locale]/posts/[slug]">) {
  const { site, locale, slug } = await params;
  const ctx = await loadSiteContext(site, locale);
  if (!ctx || ctx.localeNotFound) notFound();
  // The dashboard preview also shows drafts and posts scheduled for later.
  const post = await (ctx.preview ? getPreviewPost : getLivePost)(ctx.site.id, slug);
  if (!post) notFound();
  if (ctx.redirectToUnprefixed) permanentRedirect(ctx.unprefixedHref(`/posts/${slug}`));
  const body = post.body[ctx.locale] ?? post.body[ctx.data.settings.defaultLocale] ?? Object.values(post.body)[0];
  return (
    <SiteShell ctx={ctx} path={`/posts/${slug}`}>
      <JsonLd graph={buildJsonLd(ctx, { kind: "post", post })} />
      <DetailLayout ctx={ctx} back={{ label: ctx.t("nav.posts"), anchor: SECTION_ANCHOR.POSTS }}>
        <article className="flex flex-col gap-6">
          <header className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3 text-small text-muted">
              <Tag>{ctx.t(`post.kind.${post.kind}`)}</Tag>
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, ctx.locale)}</time>
            </div>
            <h1 className="tp-heading m-0 text-h2">{ctx.pick(post.title)}</h1>
            {post.excerpt ? <p className="m-0 text-lead text-muted">{ctx.pick(post.excerpt)}</p> : null}
          </header>
          {post.cover ? (
            <Image
              src={post.cover.src}
              width={post.cover.width}
              height={post.cover.height}
              alt={ctx.pick(post.cover.alt)}
              preload
              sizes="(min-width: 760px) 700px, 100vw"
              className="h-auto w-full rounded-card"
            />
          ) : null}
          <RichText doc={body} className="tp-prose" />
        </article>
      </DetailLayout>
    </SiteShell>
  );
}
