import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { loadClasses } from "@/lib/dashboard/collections";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { ClassesEditor, VenuesEditor } from "@/components/dashboard/editors/collection-editors";

export const metadata: Metadata = { title: "Classes" };

export default function ClassesPage({ params }: PageProps<"/dashboard/sites/[siteId]/classes">) {
  return (
    <>
      <PageHeader title="Classes" description="Your timetable. Seats and “Full” labels update on your site straight away; other changes when you publish." />
      <Suspense fallback={<PageSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/dashboard/sites/[siteId]/classes">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const { classes, venues, venueOptions } = await loadClasses(ctx.db, ctx.defaultLocale);
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <ClassesEditor siteId={siteId} items={classes} venues={venueOptions} />
      <section className="mt-10 space-y-3" aria-labelledby="venues-heading">
        <h2 id="venues-heading" className="text-lg font-semibold">
          Venues
        </h2>
        <p className="text-sm text-muted-foreground">Halls and institutes where your classes meet. They appear in the “Where classes meet” section with a map link.</p>
        <VenuesEditor siteId={siteId} items={venues} />
      </section>
    </SiteLocalesProvider>
  );
}
