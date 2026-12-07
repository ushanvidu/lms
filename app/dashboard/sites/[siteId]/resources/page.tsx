import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { loadResources } from "@/lib/dashboard/collections";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { ResourcesEditor } from "@/components/dashboard/editors/collection-editors";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Resources" };

export default function Page({ params }: PageProps<"/dashboard/sites/[siteId]/resources">) {
  return (
    <>
      <PageHeader title="Resources" description="Past papers, notes and links students can download from your site." />
      <Suspense fallback={<PageSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/dashboard/sites/[siteId]/resources">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const [items, site] = await Promise.all([loadResources(ctx.db), ctx.db.site.findUnique({ where: { id: siteId }, select: { plan: true } })]);
  const plan = site?.plan ?? "BASIC";
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <ResourcesEditor siteId={siteId} items={items} gating={PLANS[plan].gatedResources} />
    </SiteLocalesProvider>
  );
}
