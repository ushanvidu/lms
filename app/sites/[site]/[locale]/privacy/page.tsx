import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { loadSiteContext, SECTION_ANCHOR } from "@/lib/content/site-context";
import { formatDate } from "@/lib/format";
import { sitePrivacyNotice, SITE_PRIVACY_UPDATED } from "@/lib/legal/site-privacy";
import { SiteShell } from "@/components/site/chrome/site-shell";
import { DetailLayout } from "@/components/site/chrome/detail-layout";

/** Privacy notice of a teacher site (lib/legal/site-privacy.ts). Linked from the footer and forms. */
async function load(params: PageProps<"/sites/[site]/[locale]/privacy">["params"]) {
  const { site, locale } = await params;
  const ctx = await loadSiteContext(site, locale);
  return ctx && !ctx.localeNotFound ? ctx : null;
}

export async function generateMetadata({ params }: PageProps<"/sites/[site]/[locale]/privacy">): Promise<Metadata> {
  const ctx = await load(params);
  if (!ctx) return {};
  const notice = sitePrivacyNotice(ctx.locale, ctx.teacherName);
  return {
    title: `${notice.title} | ${ctx.teacherName}`,
    description: notice.lede,
    alternates: { canonical: ctx.url("/privacy") },
    // Useful to visitors, not to searchers.
    robots: { index: false, follow: true },
  };
}

export default async function PrivacyPage({ params }: PageProps<"/sites/[site]/[locale]/privacy">) {
  const ctx = await load(params);
  if (!ctx) notFound();
  if (ctx.redirectToUnprefixed) permanentRedirect(ctx.unprefixedHref("/privacy"));
  const notice = sitePrivacyNotice(ctx.locale, ctx.teacherName);
  const contacts = [
    ctx.links.whatsapp ? { href: ctx.links.whatsapp, label: "WhatsApp" } : null,
    ctx.links.tel ? { href: ctx.links.tel, label: ctx.t("mobileBar.call") } : null,
    ctx.links.mailto ? { href: ctx.links.mailto, label: ctx.data.settings.email ?? "Email" } : null,
  ].filter((c): c is { href: string; label: string } => c !== null);
  return (
    <SiteShell ctx={ctx} path="/privacy">
      <DetailLayout ctx={ctx} back={{ label: ctx.t("nav.contact"), anchor: SECTION_ANCHOR.CONTACT }}>
        <article className="flex flex-col gap-6">
          <header className="flex flex-col gap-2">
            <h1 className="tp-heading m-0 text-h2">{notice.title}</h1>
            <p className="m-0 text-lead text-muted">{notice.lede}</p>
            <p className="m-0 text-small text-muted">
              {notice.updated}: <time dateTime={SITE_PRIVACY_UPDATED}>{formatDate(SITE_PRIVACY_UPDATED, ctx.locale)}</time>
            </p>
          </header>
          {notice.sections.map((s) => (
            <section key={s.heading} className="flex flex-col gap-2">
              <h2 className="tp-heading m-0 text-h3">{s.heading}</h2>
              <p className="m-0 text-body">{s.body}</p>
            </section>
          ))}
          {contacts.length ? (
            <section className="flex flex-col gap-2">
              <h2 className="tp-heading m-0 text-h3">{notice.contact}</h2>
              <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0">
                {contacts.map((c) => (
                  <li key={c.href}>
                    <a href={c.href} className="underline underline-offset-4">
                      {c.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </article>
      </DetailLayout>
    </SiteShell>
  );
}
