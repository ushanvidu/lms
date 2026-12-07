import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { colomboDay } from "@/lib/analytics/page-view";
import { describePath, lastDays } from "@/lib/analytics/report";
import { PLANS } from "@/lib/plans";
import { payments } from "@/lib/payments";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { UpgradeNote } from "@/components/dashboard/upgrade-note";

export const metadata: Metadata = { title: "Analytics" };

export default function AnalyticsPage({ params }: PageProps<"/dashboard/sites/[siteId]/analytics">) {
  return (
    <>
      <PageHeader title="Analytics" description="Visits to your site in the last 30 days (Sri Lanka time). No cookies and no personal data: we only count pages." />
      <Suspense fallback={<PageSkeleton />}>
        <Report params={params} />
      </Suspense>
    </>
  );
}

const DAY = 86_400_000;
const number = new Intl.NumberFormat("en-LK");
const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

async function Report({ params }: { params: PageProps<"/dashboard/sites/[siteId]/analytics">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const now = new Date();
  const days = lastDays(colomboDay(now), 30);
  const from = new Date(`${days[0]}T00:00:00Z`);
  const previousFrom = new Date(from.getTime() - 30 * DAY);
  const since = new Date(now.getTime() - 30 * DAY);

  const [site, perDay, previous, topPages, leads] = await Promise.all([
    ctx.db.site.findUnique({ where: { id: siteId }, select: { plan: true, externalId: true } }),
    ctx.db.pageViewDaily.groupBy({ by: ["day"], where: { day: { gte: from } }, _sum: { views: true } }),
    ctx.db.pageViewDaily.aggregate({ where: { day: { gte: previousFrom, lt: from } }, _sum: { views: true } }),
    ctx.db.pageViewDaily.groupBy({ by: ["path"], where: { day: { gte: from } }, _sum: { views: true }, orderBy: { _sum: { views: "desc" } }, take: 10 }),
    ctx.db.lead.groupBy({ by: ["kind"], where: { createdAt: { gte: since } }, _count: true }),
  ]);
  const plan = site?.plan ?? "BASIC";
  const byDay = new Map(perDay.map((d) => [d.day.toISOString().slice(0, 10), d._sum.views ?? 0]));
  const series = days.map((day) => ({ day, views: byDay.get(day) ?? 0 }));
  const total = series.reduce((sum, d) => sum + d.views, 0);

  if (!PLANS[plan].analytics) {
    return (
      <div className="space-y-4">
        <UpgradeNote upgradeUrl={site ? payments().upgradeUrl(site, "PRO") : null}>
          Analytics are part of the Pro plan. Your site had {number.format(total)} visit{total === 1 ? "" : "s"} in the last 30 days.
        </UpgradeNote>
      </div>
    );
  }

  const before = previous._sum.views ?? 0;
  const change = before > 0 ? Math.round(((total - before) / before) * 100) : null;
  const count = (kind: string) => leads.find((l) => l.kind === kind)?._count ?? 0;
  const max = Math.max(1, ...series.map((d) => d.views));

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Page views" value={number.format(total)} note={change === null ? "First 30 days" : `${change >= 0 ? "+" : ""}${change}% on the 30 days before`} />
        <Stat label="Enquiries" value={number.format(count("ENQUIRY"))} note="From the enquiry form" />
        <Stat label="Downloads" value={number.format(count("RESOURCE_DOWNLOAD"))} note="Resources unlocked with a phone number" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Page views per day</CardTitle>
          <CardDescription>
            {shortDay.format(new Date(`${days[0]}T00:00:00Z`))} – {shortDay.format(new Date(`${days.at(-1)}T00:00:00Z`))}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex h-40 items-end gap-[3px]" aria-hidden>
            {series.map((d) => (
              <div key={d.day} className="flex-1 rounded-t-sm bg-primary/80" style={{ height: `${Math.max(2, (d.views / max) * 100)}%`, opacity: d.views ? 1 : 0.25 }} title={`${shortDay.format(new Date(`${d.day}T00:00:00Z`))}: ${d.views}`} />
            ))}
          </div>
          <table className="sr-only">
            <caption>Page views per day</caption>
            <tbody>
              {series.map((d) => (
                <tr key={d.day}>
                  <th scope="row">{shortDay.format(new Date(`${d.day}T00:00:00Z`))}</th>
                  <td>{d.views}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Most visited pages</CardTitle>
        </CardHeader>
        <CardContent>
          {topPages.length === 0 ? (
            <p className="text-sm text-muted-foreground">No visits yet. Share your link on WhatsApp to get started.</p>
          ) : (
            <ol className="divide-y">
              {topPages.map((p) => (
                <li key={p.path} className="flex items-center justify-between gap-4 py-2 text-sm">
                  <span className="truncate">{describePath(p.path)}</span>
                  <span className="tabular-nums text-muted-foreground">{number.format(p._sum.views ?? 0)}</span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Card className="gap-1 py-4">
      <CardContent className="space-y-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{note}</p>
      </CardContent>
    </Card>
  );
}
