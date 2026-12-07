import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { loadTestimonials } from "@/lib/dashboard/collections";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { TestimonialsEditor } from "@/components/dashboard/editors/collection-editors";

export const metadata: Metadata = { title: "Testimonials" };

export default function Page({ params }: PageProps<"/dashboard/sites/[siteId]/testimonials">) {
  return (
    <>
      <PageHeader title="Testimonials" description="What students and parents say about your classes." />
      <Suspense fallback={<PageSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/dashboard/sites/[siteId]/testimonials">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const items = await loadTestimonials(ctx.db);
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <TestimonialsEditor siteId={siteId} items={items} />
    </SiteLocalesProvider>
  );
}
