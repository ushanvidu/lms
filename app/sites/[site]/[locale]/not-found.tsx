import { locale, site } from "next/root-params";
import { loadSiteContext, SECTION_ANCHOR } from "@/lib/content/site-context";
import { SiteShell } from "@/components/site/chrome/site-shell";
import { ButtonLink } from "@/components/site/ui/button";

/**
 * The site's own 404, in its theme and language, with its header and footer: unknown paths
 * ([...rest]), unknown post/class/resource slugs and languages the site doesn't offer. Unknown
 * sites never get here; the proxy sends them to the platform 404 (app/global-not-found.tsx).
 */
export default async function SiteNotFound() {
  const [siteParam, localeParam] = await Promise.all([site(), locale()]);
  const ctx = siteParam && localeParam ? await loadSiteContext(siteParam, localeParam) : null;
  if (!ctx) return null; // unreachable: the layout already 404s a missing site
  const home = ctx.href("/");
  return (
    <SiteShell ctx={ctx} path="/">
      <div className="bg-bg py-16 sm:py-24">
        <div className="mx-auto flex w-full max-w-[760px] flex-col items-start gap-5 px-5 sm:px-12">
          <p className="tp-eyebrow m-0">{ctx.t("notFound.eyebrow")}</p>
          <h1 className="tp-heading m-0 text-h2">{ctx.t("notFound.title")}</h1>
          <p className="m-0 text-lead text-muted">{ctx.t("notFound.body")}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={home}>{ctx.t("notFound.home")}</ButtonLink>
            {ctx.sections.includes("CLASSES") ? (
              <ButtonLink variant="outline" href={`${home}#${SECTION_ANCHOR.CLASSES}`}>
                {ctx.t("nav.classes")}
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
