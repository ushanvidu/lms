import type { SiteContext } from "@/lib/content/site-context";
import { PLANS } from "@/lib/plans";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { formatBytes } from "@/lib/format";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { buttonClasses } from "@/components/site/ui/button";
import { Tag } from "@/components/site/ui/tag";
import { IconDownload, IconArrowRight, IconWhatsApp } from "@/components/site/icons";

export type ResourceAction = { href: string; label: string; icon: "download" | "open" | "whatsapp"; external: boolean; page?: boolean } | null;

/** Whether gated resources get the "get it free" form (lib/plans.ts gatedResources; live plan). */
export function gateOpen(ctx: SiteContext): boolean {
  return PLANS[ctx.site.plan].gatedResources;
}

export function resourceAction(r: SiteContext["data"]["resources"][number], ctx: SiteContext): ResourceAction {
  if (r.href) {
    const link = r.type === "LINK";
    return { href: r.href, label: ctx.t(link ? "resource.open" : "cta.download"), icon: link ? "open" : "download", external: link };
  }
  // Gated: on Pro the resource page has a "get it free" form; otherwise ask on WhatsApp.
  if (gateOpen(ctx)) return { href: `${ctx.href(`/resources/${r.slug}`)}#get`, label: ctx.t("resource.unlock"), icon: "download", external: false, page: true };
  return ctx.links.whatsapp ? { href: ctx.links.whatsapp, label: ctx.t("resource.request"), icon: "whatsapp", external: true } : null;
}

export function ResourceActionLink({ action, size = "sm" }: { action: ResourceAction; size?: "sm" | "md" }) {
  if (!action) return null;
  const Icon = action.icon === "download" ? IconDownload : action.icon === "whatsapp" ? IconWhatsApp : IconArrowRight;
  return (
    <a href={action.href} className={buttonClasses("outline", size)} {...(action.external ? { rel: "noopener" } : action.page ? {} : { download: "" })}>
      <Icon />
      {action.label}
    </a>
  );
}

export function ResourcesSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick, data } = ctx;
  return (
    <Section id={SECTION_ANCHOR.RESOURCES} labelledBy="resources-title">
      <div className="flex flex-col gap-8">
        <SectionHeader id="resources-title" eyebrow={t("resources.eyebrow")} title={t("resources.title")} />
        <ul className="m-0 flex list-none flex-col p-0">
          {data.resources.map((r) => (
            <li key={r.id} className="flex flex-col items-start gap-3 border-b border-line py-4 sm:flex-row sm:items-center sm:gap-4">
              <Tag>{t(`resource.type.${r.type}`)}</Tag>
              <div className="w-full min-w-0 sm:w-auto sm:flex-1">
                <a href={ctx.href(`/resources/${r.slug}`)} className="font-semibold no-underline hover:underline">
                  {pick(r.title)}
                </a>
                <p className="m-0 text-small text-muted">
                  {[r.description ? pick(r.description) : null, r.size ? formatBytes(r.size) : null].filter(Boolean).join(" · ")}
                </p>
              </div>
              <ResourceActionLink action={resourceAction(r, ctx)} />
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
