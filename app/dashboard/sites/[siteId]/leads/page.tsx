import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DownloadIcon } from "lucide-react";
import { pageContext } from "@/lib/dashboard/queries";
import { pickText } from "@/lib/dashboard/form-values";
import { LOCALE_LABELS } from "@/lib/i18n/locales";
import { Button } from "@/components/ui/button";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { LeadActions } from "@/components/dashboard/editors/lead-actions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Enquiries" };

const FILTERS = { new: { label: "New", status: ["NEW"] }, all: { label: "Inbox", status: ["NEW", "READ"] }, archived: { label: "Archived", status: ["ARCHIVED"] } } as const;
type Filter = keyof typeof FILTERS;

export default function LeadsPage({ params, searchParams }: PageProps<"/dashboard/sites/[siteId]/leads">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Leads params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" });

async function Leads({ params, searchParams }: Pick<PageProps<"/dashboard/sites/[siteId]/leads">, "params" | "searchParams">) {
  const { siteId } = await params;
  const show = (await searchParams).show;
  const filter: Filter = show === "new" || show === "archived" ? show : "all";
  const ctx = await pageContext(siteId);
  const [leads, classes, resources, counts] = await Promise.all([
    ctx.db.lead.findMany({ where: { status: { in: [...FILTERS[filter].status] } }, orderBy: { createdAt: "desc" }, take: 200 }),
    ctx.db.class.findMany({ select: { id: true, subject: true, gradeOrBatch: true } }),
    ctx.db.resource.findMany({ select: { id: true, title: true } }),
    ctx.db.lead.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const classLabel = new Map(classes.map((c) => [c.id, `${pickText(c.subject, ctx.defaultLocale)} · ${pickText(c.gradeOrBatch, ctx.defaultLocale)}`]));
  const resourceLabel = new Map(resources.map((r) => [r.id, pickText(r.title, ctx.defaultLocale)]));
  const base = `/sites/${siteId}/leads`;

  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Messages from the enquiry form on your site. Reply on WhatsApp straight from here."
        actions={
          <Button asChild variant="outline">
            <a href={`${base}/export`} download>
              <DownloadIcon aria-hidden /> Export CSV
            </a>
          </Button>
        }
      />
      <nav aria-label="Filter enquiries" className="mb-4 flex gap-1">
        {(Object.keys(FILTERS) as Filter[]).map((f) => {
          const n = f === "new" ? count("NEW") : f === "all" ? count("NEW") + count("READ") : count("ARCHIVED");
          return (
            <Link
              key={f}
              href={f === "all" ? base : `${base}?show=${f}`}
              aria-current={filter === f ? "page" : undefined}
              className={cn("rounded-md px-3 py-1.5 text-sm", filter === f ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-accent")}
            >
              {FILTERS[f].label} <span className="tabular-nums">({n})</span>
            </Link>
          );
        })}
      </nav>
      {leads.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {filter === "archived" ? "Nothing archived." : "No enquiries yet. Share your site link to get your first one."}
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {leads.map((l) => (
            <li key={l.id} className={cn("space-y-2 p-4", l.status === "NEW" && "bg-accent/40")}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="font-medium">
                  {l.status === "NEW" ? <span className="mr-2 inline-block size-2 rounded-full bg-primary align-middle" aria-label="New" /> : null}
                  {l.name ?? "No name"}
                </p>
                {l.phone ? (
                  <a href={`https://wa.me/${l.phone.replace(/^\+/, "")}`} target="_blank" rel="noopener" className="text-sm underline underline-offset-4">
                    {l.phone}
                  </a>
                ) : null}
                <p className="ml-auto text-xs text-muted-foreground">{dateFormat.format(l.createdAt)}</p>
              </div>
              {l.classId && classLabel.get(l.classId) ? <p className="text-sm text-muted-foreground">Class: {classLabel.get(l.classId)}</p> : null}
              {l.kind === "RESOURCE_DOWNLOAD" ? <p className="text-sm text-muted-foreground">Downloaded: {(l.resourceId && resourceLabel.get(l.resourceId)) || "a resource"}</p> : null}
              {l.message ? (
                <p className="text-sm whitespace-pre-wrap" lang={LOCALE_LABELS[l.locale].htmlLang}>
                  {l.message}
                </p>
              ) : null}
              <LeadActions siteId={siteId} leadId={l.id} status={l.status} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
