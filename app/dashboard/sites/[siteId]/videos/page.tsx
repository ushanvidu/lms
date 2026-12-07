import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { loadVideos } from "@/lib/dashboard/collections";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { VideosEditor } from "@/components/dashboard/editors/collection-editors";

export const metadata: Metadata = { title: "Videos" };

export default function Page({ params }: PageProps<"/dashboard/sites/[siteId]/videos">) {
  return (
    <>
      <PageHeader title="Videos" description="YouTube lessons and introductions. They load only when tapped, so your page stays fast." />
      <Suspense fallback={<PageSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/dashboard/sites/[siteId]/videos">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const items = await loadVideos(ctx.db);
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <VideosEditor siteId={siteId} items={items} />
    </SiteLocalesProvider>
  );
}
