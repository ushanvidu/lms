import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PLACEHOLDER_PARAM, sampleSite } from "@/lib/content/queries";
import { loadSiteContext, SECTION_ANCHOR } from "@/lib/content/site-context";
import { formatBytes } from "@/lib/format";
import { SiteShell } from "@/components/site/chrome/site-shell";
import { DetailLayout } from "@/components/site/chrome/detail-layout";
import { gateOpen, ResourceActionLink, resourceAction } from "@/components/site/sections/resources";
import { ResourceGate } from "@/components/site/islands/resource-gate";
import { siteTurnstileKey } from "@/lib/security/turnstile";
import { Tag } from "@/components/site/ui/tag";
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
  const slugs = site?.data.resources.map((r) => r.slug) ?? [];
  return (slugs.length ? slugs : [PLACEHOLDER_PARAM]).map((slug) => ({ slug }));
}

async function load(params: PageProps<"/sites/[site]/[locale]/resources/[slug]">["params"]) {
  const { site, locale, slug } = await params;
  const ctx = await loadSiteContext(site, locale);
  const resource = ctx?.data.resources.find((r) => r.slug === slug);
  return ctx && !ctx.localeNotFound && resource ? { ctx, resource, slug } : null;
}

export async function generateMetadata({ params }: PageProps<"/sites/[site]/[locale]/resources/[slug]">): Promise<Metadata> {
  const found = await load(params);
  if (!found) return {};
  return buildMetadata(found.ctx, { kind: "resource", resource: found.resource });
}

export default async function ResourcePage({ params }: PageProps<"/sites/[site]/[locale]/resources/[slug]">) {
  const found = await load(params);
  if (!found) notFound();
  const { ctx, resource, slug } = found;
  if (ctx.redirectToUnprefixed) permanentRedirect(ctx.unprefixedHref(`/resources/${slug}`));
  const { t, pick } = ctx;
  return (
    <SiteShell ctx={ctx} path={`/resources/${slug}`}>
      <JsonLd graph={buildJsonLd(ctx, { kind: "resource", resource })} />
      <DetailLayout ctx={ctx} back={{ label: t("nav.resources"), anchor: SECTION_ANCHOR.RESOURCES }}>
        <article className="flex flex-col items-start gap-6">
          <Tag>
            {t(`resource.type.${resource.type}`)}
            {resource.size ? ` · ${formatBytes(resource.size)}` : ""}
          </Tag>
          <h1 className="tp-heading m-0 text-h2">{pick(resource.title)}</h1>
          {resource.description ? <p className="m-0 text-lead text-muted">{pick(resource.description)}</p> : null}
          {resource.gated && gateOpen(ctx) ? (
            <ResourceGate
              siteId={ctx.data.site.id}
              resourceId={resource.id}
              locale={ctx.locale}
              turnstileSiteKey={siteTurnstileKey(ctx.site)}
              labels={{
                title: t("gate.title"),
                lede: t("gate.lede"),
                name: t("form.name"),
                phone: t("form.phone"),
                submit: t("gate.submit"),
                sending: t("form.sending"),
                checking: t("form.checking"),
                ready: t("gate.ready"),
                download: t("cta.download"),
                privacy: t("gate.privacy"),
                privacyLink: t("form.privacyLink"),
                privacyHref: ctx.href("/privacy"),
                honeypot: t("form.honeypot"),
                errors: { name: t("form.error.name"), phone: t("form.error.phone"), rate: t("form.error.rate"), verify: t("form.error.verify"), server: t("form.error.server") },
              }}
            />
          ) : (
            <ResourceActionLink action={resourceAction(resource, ctx)} size="md" />
          )}
        </article>
      </DetailLayout>
    </SiteShell>
  );
}
