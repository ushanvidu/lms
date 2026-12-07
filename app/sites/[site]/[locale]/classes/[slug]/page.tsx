import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PLACEHOLDER_PARAM, sampleSite } from "@/lib/content/queries";
import { loadSiteContext, SECTION_ANCHOR } from "@/lib/content/site-context";
import { FEW_SEATS } from "@/lib/content/class-view";
import { formatDate, formatFee, formatSlot, seatsLabel } from "@/lib/format";
import { SiteShell } from "@/components/site/chrome/site-shell";
import { DetailLayout } from "@/components/site/chrome/detail-layout";
import { classPlace, enrolTarget } from "@/components/site/sections/classes";
import { ButtonLink, buttonClasses } from "@/components/site/ui/button";
import { Tag } from "@/components/site/ui/tag";
import { IconWhatsApp } from "@/components/site/icons";
import { JsonLd } from "@/components/site/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { buildJsonLd } from "@/lib/seo/jsonld";

/**
 * The whole page is URL-specific, and the brief wants every word in the server HTML, so a
 * navigation here waits for the server instead of streaming into a generic shell.
 */
export const instant = false;

export async function generateStaticParams({ params }: { params: { site: string } }) {
  const site = await sampleSite(params.site);
  const slugs = site?.data.classes.map((c) => c.slug) ?? [];
  return (slugs.length ? slugs : [PLACEHOLDER_PARAM]).map((slug) => ({ slug }));
}

async function load(params: PageProps<"/sites/[site]/[locale]/classes/[slug]">["params"]) {
  const { site, locale, slug } = await params;
  const ctx = await loadSiteContext(site, locale);
  const cls = ctx?.classes.find((c) => c.slug === slug);
  return ctx && !ctx.localeNotFound && cls ? { ctx, cls, slug } : null;
}

export async function generateMetadata({ params }: PageProps<"/sites/[site]/[locale]/classes/[slug]">): Promise<Metadata> {
  const found = await load(params);
  if (!found) return {};
  return buildMetadata(found.ctx, { kind: "class", cls: found.cls });
}

export default async function ClassPage({ params }: PageProps<"/sites/[site]/[locale]/classes/[slug]">) {
  const found = await load(params);
  if (!found) notFound();
  const { ctx, cls, slug } = found;
  if (ctx.redirectToUnprefixed) permanentRedirect(ctx.unprefixedHref(`/classes/${slug}`));
  const { t, pick } = ctx;
  const full = cls.status === "FULL";
  const target = enrolTarget(cls, ctx);
  const seats = full ? t("class.full") : seatsLabel(cls.seatsLeft, t, FEW_SEATS);
  const rows: [string, string][] = [
    [t("class.where"), classPlace(cls, ctx)],
    [t("class.schedule"), cls.schedule.map((s) => formatSlot(s, t)).join("\n")],
    ...(cls.startDate ? ([[t("class.startLabel"), formatDate(cls.startDate, ctx.locale)]] as [string, string][]) : []),
    ...(cls.feeLkr != null ? ([[t("class.feeLabel"), `${formatFee(cls.feeLkr, t)} ${t("class.perMonth")}`]] as [string, string][]) : []),
  ];
  return (
    <SiteShell ctx={ctx} path={`/classes/${slug}`}>
      <JsonLd graph={buildJsonLd(ctx, { kind: "class", cls })} />
      <DetailLayout ctx={ctx} back={{ label: t("nav.classes"), anchor: SECTION_ANCHOR.CLASSES }}>
        <article className="flex flex-col gap-6">
          <header className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Tag variant="solid">{pick(cls.gradeOrBatch)}</Tag>
              <Tag>{t(`class.type.${cls.type}`)}</Tag>
              <Tag>{t(`class.mode.${cls.mode}`)}</Tag>
            </div>
            <h1 className="tp-heading m-0 text-h2">
              {pick(cls.subject)}
              {"\u00a0·\u00a0"}
              {pick(cls.gradeOrBatch)}
            </h1>
            <p className="m-0 text-muted">
              {t(`class.syllabus.${cls.syllabus}`)} · {t(`class.medium.${cls.medium}`)}
            </p>
          </header>
          {cls.description ? <p className="m-0 text-lead">{pick(cls.description)}</p> : null}
          <dl className="m-0 grid gap-4 border-y border-line py-6 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt className="text-small text-muted">{k}</dt>
                <dd className="tp-num m-0 whitespace-pre-line font-semibold">{v}</dd>
              </div>
            ))}
            {seats ? (
              <div>
                <dt className="text-small text-muted">{t("class.seatsLabel")}</dt>
                <dd className="m-0 font-semibold">{seats}</dd>
              </div>
            ) : null}
          </dl>
          <div className="flex flex-wrap gap-3">
            {full ? (
              <span aria-disabled="true" className={buttonClasses("outline", "md", "cursor-not-allowed opacity-70")}>
                {t("class.full")}
              </span>
            ) : (
              <ButtonLink href={target.href} {...(target.external ? { rel: "noopener" } : {})}>
                {t("cta.enrolClass")}
              </ButtonLink>
            )}
            {ctx.links.whatsapp ? (
              <ButtonLink href={ctx.links.whatsapp} variant="outline" icon={<IconWhatsApp />} rel="noopener">
                {t("class.askWhatsapp")}
              </ButtonLink>
            ) : null}
          </div>
        </article>
      </DetailLayout>
    </SiteShell>
  );
}
