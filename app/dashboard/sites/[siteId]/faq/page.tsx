import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { loadFaqs } from "@/lib/dashboard/collections";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { FaqEditor } from "@/components/dashboard/editors/collection-editors";

export const metadata: Metadata = { title: "FAQ" };

export default function Page({ params }: PageProps<"/dashboard/sites/[siteId]/faq">) {
  return (
    <>
      <PageHeader title="FAQ" description="Answers to the questions parents ask you most." />
      <Suspense fallback={<PageSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/dashboard/sites/[siteId]/faq">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const items = await loadFaqs(ctx.db);
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <FaqEditor siteId={siteId} items={items} />
    </SiteLocalesProvider>
  );
}
