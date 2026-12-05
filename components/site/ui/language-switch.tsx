import { LOCALE_LABELS, type Locale } from "@/lib/i18n/locales";

/**
 * Language links (EN · සිං · த). Plain links to the same page in each enabled language, so it
 * works without JS; the compact menu version for small screens is a client island in phase 3.
 */
export function LanguageSwitch({ current, links, label }: { current: Locale; links: { locale: Locale; href: string }[]; label: string }) {
  if (links.length < 2) return null;
  const short: Record<Locale, string> = { en: "EN", si: "සිං", ta: "த" };
  return (
    <nav aria-label={label} className="flex items-center gap-1">
      {links.map(({ locale, href }) => (
        <a
          key={locale}
          href={href}
          hrefLang={LOCALE_LABELS[locale].htmlLang}
          lang={LOCALE_LABELS[locale].htmlLang}
          aria-current={locale === current ? "true" : undefined}
          title={LOCALE_LABELS[locale].native}
          className="tp-transition inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-2.5 text-small font-semibold no-underline hover:bg-tint aria-[current=true]:bg-primary aria-[current=true]:text-on-primary"
        >
          {short[locale]}
        </a>
      ))}
    </nav>
  );
}
