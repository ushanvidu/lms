import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { loadSiteContext } from "@/lib/content/site-context";
import { SiteShell } from "@/components/site/chrome/site-shell";
import { SECTIONS } from "@/components/site/sections";
import { JsonLd } from "@/components/site/json-ld";
import { buildMetadata, type SitePage } from "@/lib/seo/metadata";
import { buildJsonLd } from "@/lib/seo/jsonld";

const HOME: SitePage = { kind: "home" };

export async function generateMetadata({ params }: PageProps<"/sites/[site]/[locale]">): Promise<Metadata> {
  const { site, locale } = await params;
  const ctx = await loadSiteContext(site, locale);
  return ctx && !ctx.localeNotFound ? buildMetadata(ctx, HOME) : {};
}

/** The one-page site: sections in the teacher's order; switched-off and empty ones are skipped. */
export default async function SiteHomePage({ params }: PageProps<"/sites/[site]/[locale]">) {
  const { site, locale } = await params;
  const ctx = await loadSiteContext(site, locale);
  if (!ctx || ctx.localeNotFound) notFound();
  if (ctx.redirectToUnprefixed) permanentRedirect(ctx.unprefixedHref("/"));
  return (
    <SiteShell ctx={ctx} path="/">
      <JsonLd graph={buildJsonLd(ctx, HOME)} />
      {ctx.sections.map((key) => {
        const Section = SECTIONS[key];
        return <Section key={key} ctx={ctx} />;
      })}
    </SiteShell>
  );
}
