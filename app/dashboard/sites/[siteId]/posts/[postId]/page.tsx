import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { assetPreviews, pageContext } from "@/lib/dashboard/queries";
import { toLocalizedForm } from "@/lib/dashboard/form-values";
import { dateToColomboLocal } from "@/lib/validation/dashboard";
import { tiptapDocSchema } from "@/lib/validation/rich-text";
import { LOCALES } from "@/lib/i18n/locales";
import type { TiptapDoc } from "@/lib/rich-text/doc";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { PostEditor, type PostValues } from "@/components/dashboard/editors/post-editor";

export const metadata: Metadata = { title: "Post" };

/** /posts/new creates a post; /posts/{id} edits one. */
export default function PostPage({ params }: PageProps<"/dashboard/sites/[siteId]/posts/[postId]">) {
  return (
    <>
      <Link href="./" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        ← All posts
      </Link>
      <Suspense fallback={<PageSkeleton />}>
        <Post params={params} />
      </Suspense>
    </>
  );
}

const EMPTY: PostValues = { slug: "", kind: "NEWS", title: { en: "", si: "", ta: "" }, excerpt: { en: "", si: "", ta: "" }, body: {}, coverAssetId: null, status: "DRAFT", publishAt: "" };

async function Post({ params }: { params: PageProps<"/dashboard/sites/[siteId]/posts/[postId]">["params"] }) {
  const { siteId, postId } = await params;
  const ctx = await pageContext(siteId);
  const isNew = postId === "new";
  const post = isNew ? null : await ctx.db.post.findFirst({ where: { id: postId } });
  if (!isNew && !post) notFound();

  let values = EMPTY;
  let coverUrl: string | null = null;
  if (post) {
    const body: Partial<Record<(typeof LOCALES)[number], TiptapDoc | null>> = {};
    const stored = (post.body ?? {}) as Record<string, unknown>;
    for (const l of LOCALES) {
      const doc = tiptapDocSchema.safeParse(stored[l]);
      body[l] = doc.success ? doc.data : null;
    }
    values = {
      slug: post.slug,
      kind: post.kind,
      title: toLocalizedForm(post.title),
      excerpt: toLocalizedForm(post.excerpt),
      body,
      coverAssetId: post.coverAssetId,
      status: post.status,
      publishAt: post.publishedAt ? dateToColomboLocal(post.publishedAt) : "",
    };
    coverUrl = post.coverAssetId ? ((await assetPreviews(ctx.db, [post.coverAssetId]))[post.coverAssetId]?.url ?? null) : null;
  }

  return (
    <div className="mt-3">
      <PageHeader title={isNew ? "New post" : "Edit post"} />
      <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
        <PostEditor siteId={siteId} id={post?.id ?? null} values={values} coverUrl={coverUrl} sitePostsPath="/posts" />
      </SiteLocalesProvider>
    </div>
  );
}
