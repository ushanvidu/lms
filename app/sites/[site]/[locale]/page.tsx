import { notFound, permanentRedirect } from "next/navigation";
import { loadSiteContext } from "@/lib/content/site-context";
import { SiteShell } from "@/components/site/chrome/site-shell";
import { SECTIONS } from "@/components/site/sections";

/** The one-page site: sections in the teacher's order; switched-off and empty ones are skipped. */
export default async function SiteHomePage({ params }: PageProps<"/sites/[site]/[locale]">) {
  const { site, locale } = await params;
  const ctx = await loadSiteContext(site, locale);
  if (!ctx || ctx.localeNotFound) notFound();
  if (ctx.redirectToUnprefixed) permanentRedirect(ctx.unprefixedHref("/"));
  return (
    <SiteShell ctx={ctx} path="/">
      {ctx.sections.map((key) => {
        const Section = SECTIONS[key];
        return <Section key={key} ctx={ctx} />;
      })}
    </SiteShell>
  );
}
