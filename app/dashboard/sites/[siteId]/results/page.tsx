import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { loadResults } from "@/lib/dashboard/collections";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { ResultsEditor } from "@/components/dashboard/editors/collection-editors";

export const metadata: Metadata = { title: "Results" };

export default function Page({ params }: PageProps<"/dashboard/sites/[siteId]/results">) {
  return (
    <>
      <PageHeader title="Results" description="Exam results of your past students: the strongest reason parents choose a teacher." />
      <Suspense fallback={null}>
        <ConsentFormLinks params={params} />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/dashboard/sites/[siteId]/results">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const items = await loadResults(ctx.db);
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <ResultsEditor siteId={siteId} items={items} />
    </SiteLocalesProvider>
  );
}

/** The printable consent form, in each of the site's languages. */
async function ConsentFormLinks({ params }: { params: PageProps<"/dashboard/sites/[siteId]/results">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const names: Record<string, string> = { en: "English", si: "Sinhala", ta: "Tamil" };
  return (
    <p className="mb-6 text-sm text-muted-foreground">
      Before adding a student, ask them (and a parent if they are under 18) to sign the consent form:{" "}
      {ctx.enabledLocales.map((l, i) => (
        <span key={l}>
          {i > 0 ? " · " : ""}
          <a href={`/sites/${siteId}/results/consent-form?lang=${l}`} target="_blank" rel="noopener" className="underline underline-offset-4">
            {names[l]}
          </a>
        </span>
      ))}
    </p>
  );
}
