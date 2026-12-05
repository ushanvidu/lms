import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import type { CopyKey } from "@/lib/i18n/copy";
import type { SectionKey } from "@/lib/generated/prisma/enums";
import { ButtonLink } from "@/components/site/ui/button";
import { LanguageSwitch } from "@/components/site/ui/language-switch";
import { initials } from "@/components/site/sections/hero";

const NAV: Partial<Record<SectionKey, CopyKey>> = {
  ABOUT: "nav.about",
  CLASSES: "nav.classes",
  RESULTS: "nav.results",
  RESOURCES: "nav.resources",
  POSTS: "nav.posts",
  FAQ: "nav.faq",
  CONTACT: "nav.contact",
};

/**
 * Sticky header. Desktop: brand, section links, language, LMS login, Enrol. Phones: brand + Enrol,
 * and a swipeable strip of section links underneath (no menu to open, no JS).
 */
export function SiteHeader({ ctx, languageLinks }: { ctx: SiteContext; languageLinks: { locale: SiteContext["locale"]; href: string }[] }) {
  const { t, pick, data } = ctx;
  const home = ctx.href("/");
  const links = ctx.sections.flatMap((k) => (NAV[k] ? [{ href: `${home}#${SECTION_ANCHOR[k]}`, label: t(NAV[k]) }] : []));
  const enrolHref = ctx.sections.includes("CLASSES") ? `${home}#${SECTION_ANCHOR.CLASSES}` : (ctx.links.whatsapp ?? `${home}#${SECTION_ANCHOR.CONTACT}`);
  const subject = data.settings.subjects[0] ? pick(data.settings.subjects[0]) : "";
  const linkClass = "tp-transition inline-flex min-h-11 shrink-0 items-center rounded-control px-3 text-small font-medium no-underline hover:bg-tint";
  return (
    <header className="tp-border sticky top-0 z-30 border-x-0 border-t-0 border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="mx-auto flex min-h-16 w-full max-w-[1296px] items-center gap-4 px-5 sm:px-12">
        <a href={`${home}#${SECTION_ANCHOR.HERO}`} className="flex min-w-0 items-center gap-3 no-underline">
          <span aria-hidden="true" className="tp-heading grid size-10 shrink-0 place-items-center rounded-full bg-primary text-small text-on-primary">
            {initials(ctx.teacherName)}
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-semibold">{ctx.teacherName}</span>
            {subject ? <span className="block truncate text-small text-muted">{subject}</span> : null}
          </span>
        </a>
        <nav aria-label={t("nav.sections")} className="ml-4 hidden items-center gap-1 xl:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className={linkClass}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSwitch current={ctx.locale} links={languageLinks} label={t("lang.label")} />
          </div>
          {ctx.links.lmsLogin ? (
            <a href={ctx.links.lmsLogin} rel="noopener" className={`${linkClass} hidden md:inline-flex`}>
              {t("header.lmsLogin")}
            </a>
          ) : null}
          <ButtonLink href={enrolHref} size="sm">
            {t("cta.enrol")}
          </ButtonLink>
        </div>
      </div>
      <nav aria-label={t("nav.sections")} className="mx-auto flex w-full max-w-[1296px] items-center gap-1 overflow-x-auto px-3 pb-2 sm:px-10 xl:hidden">
        {links.map((l) => (
          <a key={l.href} href={l.href} className={linkClass}>
            {l.label}
          </a>
        ))}
        {ctx.links.lmsLogin ? (
          <a href={ctx.links.lmsLogin} rel="noopener" className={`${linkClass} md:hidden`}>
            {t("header.lmsLogin")}
          </a>
        ) : null}
        <div className="ml-auto sm:hidden">
          <LanguageSwitch current={ctx.locale} links={languageLinks} label={t("lang.label")} />
        </div>
      </nav>
    </header>
  );
}
