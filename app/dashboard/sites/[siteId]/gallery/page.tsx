import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { loadGallery } from "@/lib/dashboard/collections";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { GalleryEditor } from "@/components/dashboard/editors/collection-editors";

export const metadata: Metadata = { title: "Gallery" };

export default function Page({ params }: PageProps<"/dashboard/sites/[siteId]/gallery">) {
  return (
    <>
      <PageHeader title="Gallery" description="Photos of your classes and hall." />
      <Suspense fallback={<PageSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/dashboard/sites/[siteId]/gallery">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const items = await loadGallery(ctx.db);
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <GalleryEditor siteId={siteId} items={items} />
    </SiteLocalesProvider>
  );
}
