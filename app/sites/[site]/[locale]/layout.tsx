import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { themeRootProps } from "@/components/site/theme-root";
import { Notice } from "@/components/site/ui/notice";
import { DEFAULT_LOCALE_PARAM, loadSiteContext } from "@/lib/content/site-context";
import { sampleSiteSlugs } from "@/lib/content/queries";
import "@/app/site.css";

/**
 * Root layout of every teacher site. proxy.ts rewrites {slug}.PLATFORM_DOMAIN/... to
 * /sites/{slug}/{default|si|ta|en}/... (docs/architecture.md §1).
 */
export async function generateStaticParams() {
  const slugs = await sampleSiteSlugs();
  return slugs.map((site) => ({ site, locale: DEFAULT_LOCALE_PARAM }));
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export async function generateMetadata({ params }: LayoutProps<"/sites/[site]/[locale]">): Promise<Metadata> {
  const { site, locale } = await params;
  const ctx = await loadSiteContext(site, locale);
  if (!ctx) return {};
  const subject = ctx.data.settings.subjects[0] ? ctx.pick(ctx.data.settings.subjects[0]) : "";
  const fallback = [ctx.teacherName, subject].filter(Boolean).join(" · ");
  return {
    title: { default: ctx.pick(ctx.data.settings.seoTitle) || fallback, template: `%s · ${ctx.teacherName}` },
    description: ctx.pick(ctx.data.settings.seoDescription) || ctx.pick(ctx.data.profile.bio).slice(0, 160) || undefined,
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/sites/[site]/[locale]">) {
  const { site, locale } = await params;
  const ctx = await loadSiteContext(site, locale);
  if (!ctx) notFound();
  // The fixed phone action bar is 3.5rem tall; pad the page so it never covers the footer.
  const { lang, ...bodyProps } = themeRootProps(ctx.theme, ctx.locale, "m-0 min-h-dvh pb-[calc(3.5rem+env(safe-area-inset-bottom))] sm:pb-0");
  return (
    <html lang={lang} className="scroll-pt-28">
      <body {...bodyProps}>
        {ctx.data.site.isDemo ? <Notice>{ctx.t("demo.notice")}</Notice> : null}
        {children}
      </body>
    </html>
  );
}
