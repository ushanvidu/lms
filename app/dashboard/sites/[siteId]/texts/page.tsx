import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { copyOverridesSchema } from "@/lib/validation/copy";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { TextsEditor } from "@/components/dashboard/editors/texts-editor";

export const metadata: Metadata = { title: "Site texts" };

export default function TextsPage({ params }: PageProps<"/dashboard/sites/[siteId]/texts">) {
  return (
    <>
      <PageHeader title="Site texts" description="Rewrite any built-in word on your site, such as “Enrol” or a section heading, in any language." />
      <Suspense fallback={<PageSkeleton />}>
        <Texts params={params} />
      </Suspense>
    </>
  );
}

async function Texts({ params }: { params: PageProps<"/dashboard/sites/[siteId]/texts">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const s = await ctx.db.siteSettings.findFirst({ select: { copyOverrides: true } });
  const parsed = copyOverridesSchema.safeParse(s?.copyOverrides ?? {});
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <TextsEditor siteId={siteId} values={parsed.success ? parsed.data : {}} />
    </SiteLocalesProvider>
  );
}
