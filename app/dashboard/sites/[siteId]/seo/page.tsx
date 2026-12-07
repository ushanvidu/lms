import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { toLocalizedForm } from "@/lib/dashboard/form-values";
import { getDraftSite } from "@/lib/content/queries";
import { buildSiteContext } from "@/lib/content/site-context";
import { pageDescription, pageTitle } from "@/lib/seo/metadata";
import { env } from "@/lib/env";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { SeoEditor, type SeoDefaults } from "@/components/dashboard/editors/settings-editors";

export const metadata: Metadata = { title: "Search (SEO)" };

export default function SeoPage({ params }: PageProps<"/dashboard/sites/[siteId]/seo">) {
  return (
    <>
      <PageHeader title="Search (SEO)" description="How your site appears on Google and when shared on WhatsApp." />
      <Suspense fallback={<PageSkeleton />}>
        <Seo params={params} />
      </Suspense>
    </>
  );
}

async function Seo({ params }: { params: PageProps<"/dashboard/sites/[siteId]/seo">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const s = await ctx.db.siteSettings.findFirst({ select: { seoTitle: true, seoDescription: true } });
  const site = await ctx.db.site.findUnique({ where: { id: siteId }, select: { slug: true } });
  const draft = site ? await getDraftSite(site.slug) : null;

  // The automatic title and description (what an empty field means), from the current draft.
  const defaults: SeoDefaults = {};
  if (draft) {
    const auto = { ...draft, data: { ...draft.data, settings: { ...draft.data.settings, seoTitle: null, seoDescription: null } } };
    for (const locale of ctx.enabledLocales) {
      const c = buildSiteContext({ site: auto, siteParam: draft.slug, localeParam: locale, live: [], posts: [], platformDomain: env().PLATFORM_DOMAIN, lmsLogin: null });
      defaults[locale] = { title: pageTitle(c, { kind: "home" }), description: pageDescription(c, { kind: "home" }), url: c.url("/") };
    }
  }
  return (
    <SiteLocalesProvider locales={ctx.enabledLocales} defaultLocale={ctx.defaultLocale}>
      <SeoEditor siteId={siteId} values={{ seoTitle: toLocalizedForm(s?.seoTitle), seoDescription: toLocalizedForm(s?.seoDescription) }} defaults={defaults} />
    </SiteLocalesProvider>
  );
}
