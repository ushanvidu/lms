import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { pageContext } from "@/lib/dashboard/queries";
import { pickText } from "@/lib/dashboard/form-values";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { DeletePostButton } from "@/components/dashboard/editors/delete-post-button";

export const metadata: Metadata = { title: "Posts" };

export default function PostsPage({ params }: PageProps<"/dashboard/sites/[siteId]/posts">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Posts params={params} />
    </Suspense>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" });

async function Posts({ params }: { params: PageProps<"/dashboard/sites/[siteId]/posts">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const posts = await ctx.db.post.findMany({ orderBy: [{ publishedAt: { sort: "desc", nulls: "first" } }, { updatedAt: "desc" }], select: { id: true, title: true, status: true, publishedAt: true, updatedAt: true } });
  const now = new Date();
  return (
    <>
      <PageHeader
        title="Posts"
        description="News, announcements and articles. Posts appear on your site without pressing Publish."
        actions={
          <Button asChild>
            <Link href={`/sites/${siteId}/posts/new`}>
              <PlusIcon aria-hidden /> New post
            </Link>
          </Button>
        }
      />
      {posts.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">No posts yet. Announce a new batch, share exam tips or post results day news.</div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {posts.map((p) => {
            const live = p.status !== "DRAFT" && p.publishedAt && p.publishedAt <= now;
            const label = p.status === "DRAFT" ? "Draft" : live ? "Live" : "Scheduled";
            return (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <Link href={`/sites/${siteId}/posts/${p.id}`} className="block truncate text-sm font-medium underline-offset-4 hover:underline">
                    {pickText(p.title, ctx.defaultLocale) || "Untitled"}
                  </Link>
                  <p className="text-xs text-muted-foreground">{p.publishedAt ? dateFormat.format(p.publishedAt) : `Edited ${dateFormat.format(p.updatedAt)}`}</p>
                </div>
                <Badge variant={label === "Live" ? "success" : label === "Scheduled" ? "warning" : "secondary"}>{label}</Badge>
                <DeletePostButton siteId={siteId} postId={p.id} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
