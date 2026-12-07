import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2Icon, CircleIcon, ExternalLinkIcon } from "lucide-react";
import { pageContext, siteSummary } from "@/lib/dashboard/queries";
import { pickText } from "@/lib/dashboard/form-values";
import { env } from "@/lib/env";
import { canonicalSiteOrigin } from "@/lib/tenancy/route";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { ShareButtons } from "@/components/dashboard/share-buttons";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage({ params }: PageProps<"/dashboard/sites/[siteId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview params={params} />
    </Suspense>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" });

async function Overview({ params }: { params: PageProps<"/dashboard/sites/[siteId]">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const site = await siteSummary(ctx.db, siteId);
  const profile = await ctx.db.teacherProfile.findFirst({ select: { name: true } });
  const url = canonicalSiteOrigin(site, env().PLATFORM_DOMAIN);
  const live = site.status === "ACTIVE" && Boolean(site.publishedSnapshot);
  const base = `/sites/${siteId}`;
  const name = pickText(profile?.name, ctx.defaultLocale);

  const steps = [
    {
      done: Boolean(site.settings?.googleBusinessUrl),
      title: "Create your Google Business Profile",
      body: "Parents search “maths class near me” on Google Maps. A free Business Profile puts you there. Then paste its link on the Contact page.",
      action: (
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <a href="https://business.google.com/create" target="_blank" rel="noopener">
              Open Google Business <ExternalLinkIcon aria-hidden />
            </a>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link href={`${base}/contact`}>Add the link</Link>
          </Button>
        </div>
      ),
    },
    {
      done: site.counts.classes >= 3,
      title: "Add 3 classes",
      body: `Your timetable is what parents look for first. ${site.counts.classes === 0 ? "No classes yet." : `${site.counts.classes} of 3 added.`}`,
      action: (
        <Button asChild size="sm" variant="outline">
          <Link href={`${base}/classes`}>Add classes</Link>
        </Button>
      ),
    },
    {
      done: site.counts.results > 0,
      title: "Add results",
      body: "Real results from past students build trust. Only add students who agreed to be shown.",
      action: (
        <Button asChild size="sm" variant="outline">
          <Link href={`${base}/results`}>Add results</Link>
        </Button>
      ),
    },
    {
      done: site.shared,
      title: "Share your link",
      body: live ? "Send your site to your class WhatsApp groups and post it on Facebook." : "Publish your site first, then share it.",
      action: <ShareButtons siteId={siteId} url={url} text={name ? `${name} – classes and timetable:` : "My classes and timetable:"} disabled={!live} />,
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <>
      <PageHeader title={name ? `Welcome, ${name.split(" ")[0]}` : "Overview"} description="Edit your site on the left, check it in the preview, then press Publish." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="gap-1 py-4">
          <CardHeader className="px-4">
            <CardDescription>Your site</CardDescription>
          </CardHeader>
          <CardContent className="px-4">
            {live ? (
              <a href={url} target="_blank" rel="noopener" className="font-medium break-all underline-offset-4 hover:underline">
                {url.replace(/^https?:\/\//, "")}
              </a>
            ) : (
              <p className="font-medium break-all">{url.replace(/^https?:\/\//, "")}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">{live ? "Live" : site.status === "SUSPENDED" ? "Suspended: contact support" : "Not published yet"}</p>
          </CardContent>
        </Card>
        <Card className="gap-1 py-4">
          <CardHeader className="px-4">
            <CardDescription>New enquiries</CardDescription>
          </CardHeader>
          <CardContent className="px-4">
            <Link href={`${base}/leads`} className="text-2xl font-semibold tabular-nums underline-offset-4 hover:underline">
              {site.counts.newLeads}
            </Link>
          </CardContent>
        </Card>
        <Card className="gap-1 py-4">
          <CardHeader className="px-4">
            <CardDescription>Last published</CardDescription>
          </CardHeader>
          <CardContent className="px-4">
            <p className="font-medium">{site.publishedSnapshot ? dateFormat.format(site.publishedSnapshot.createdAt) : "Never"}</p>
            <p className="mt-1 text-xs text-muted-foreground">{site.hasUnpublishedChanges ? "You have unpublished changes" : "Everything is published"}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Get your first students</CardTitle>
          <CardDescription>
            {doneCount} of {steps.length} done
          </CardDescription>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full bg-success" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
        </CardHeader>
        <CardContent>
          <ol className="divide-y">
            {steps.map((step) => (
              <li key={step.title} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                {step.done ? <CheckCircle2Icon className="mt-0.5 size-5 shrink-0 text-success" aria-hidden /> : <CircleIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground/50" aria-hidden />}
                <div className="min-w-0 flex-1 space-y-2">
                  <p className={cn("font-medium", step.done && "text-muted-foreground line-through decoration-1")}>
                    {step.title}
                    <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
                  </p>
                  {!step.done ? (
                    <>
                      <p className="text-sm text-muted-foreground">{step.body}</p>
                      {step.action}
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </>
  );
}
