import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { toLocalizedForm, toLocalizedList } from "@/lib/dashboard/form-values";
import { DISTRICTS } from "@/lib/validation/dashboard";
import { CLASS_LEVELS, type ClassLevel } from "@/lib/content/levels";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { DetailsEditor, LanguagesEditor } from "@/components/dashboard/editors/settings-editors";

export const metadata: Metadata = { title: "Details & languages" };

export default function DetailsPage({ params }: PageProps<"/dashboard/sites/[siteId]/details">) {
  return (
    <>
      <PageHeader title="Details & languages" description="What you teach, where, and in which languages your site appears." />
      <Suspense fallback={<PageSkeleton />}>
        <Details params={params} />
      </Suspense>
    </>
  );
}

async function Details({ params }: { params: PageProps<"/dashboard/sites/[siteId]/details">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const s = await ctx.db.siteSettings.findFirst({ select: { town: true, district: true, subjects: true, levels: true } });
  const district = (DISTRICTS as readonly string[]).includes(s?.district ?? "") ? (s?.district as (typeof DISTRICTS)[number]) : "";
  const subjects = toLocalizedList(s?.subjects);
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <div className="space-y-6">
        <DetailsEditor
          siteId={siteId}
          values={{
            town: toLocalizedForm(s?.town),
            district,
            subjects: subjects.length ? subjects : [toLocalizedForm(null)],
            levels: (s?.levels ?? []).filter((l): l is ClassLevel => (CLASS_LEVELS as readonly string[]).includes(l)),
          }}
        />
        <LanguagesEditor siteId={siteId} values={{ defaultLocale: ctx.defaultLocale, enabledLocales: ctx.enabledLocales }} />
      </div>
    </SiteLocalesProvider>
  );
}
