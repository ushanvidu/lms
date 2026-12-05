import type { ReactNode } from "react";
import type { SiteContext } from "@/lib/content/site-context";
import { localePath } from "@/lib/content/links";
import { env, platformOrigins } from "@/lib/env";
import { SiteHeader } from "@/components/site/chrome/site-header";
import { SiteFooter } from "@/components/site/chrome/site-footer";

/** Header, <main> and footer around a page. `path` is the page's path without a locale prefix. */
export function SiteShell({ ctx, path, children }: { ctx: SiteContext; path: string; children: ReactNode }) {
  const s = ctx.data.settings;
  const languageLinks = s.enabledLocales.map((locale) => ({ locale, href: localePath(locale, s.defaultLocale, path) }));
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-control bg-primary px-4 py-3 text-on-primary focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {ctx.t("nav.skipToContent")}
      </a>
      <SiteHeader ctx={ctx} languageLinks={languageLinks} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter ctx={ctx} platformUrl={platformOrigins(env().PLATFORM_DOMAIN).marketing} />
    </>
  );
}
