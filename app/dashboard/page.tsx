import { Suspense } from "react";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/roles";
import { listSitesForUser } from "@/lib/db/platform";
import { env } from "@/lib/env";
import { canonicalSiteOrigin } from "@/lib/tenancy/route";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { TopBar, TopBarFallback } from "@/components/dashboard/top-bar";

export default function DashboardHome() {
  return (
    <>
      <Suspense fallback={<TopBarFallback />}>
        <TopBar />
      </Suspense>
      <main id="main" className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <Suspense fallback={<PageSkeleton />}>
          <SitesForCurrentUser />
        </Suspense>
      </main>
    </>
  );
}

const STATUS = {
  DRAFT: { label: "Draft", variant: "secondary" },
  ACTIVE: { label: "Live", variant: "success" },
  SUSPENDED: { label: "Suspended", variant: "destructive" },
} as const;

const ROLE = { OWNER: "Owner", EDITOR: "Editor", VIEWER: "Viewer" } as const;

async function SitesForCurrentUser() {
  const user = await requireUser();
  const memberships = await listSitesForUser(user.id);
  const { PLATFORM_DOMAIN } = env();
  const newSite = (
    <Button asChild>
      <Link href="/new">
        <PlusIcon aria-hidden /> Create a site
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader title="Your sites" description={isSuperAdmin(user) ? "You are a super-admin. Every site is listed under Admin." : undefined} actions={memberships.length > 0 ? newSite : null} />
      {memberships.length === 0 ? (
        <Card className="items-center text-center">
          <CardHeader>
            <CardTitle className="text-xl">Let&apos;s build your site</CardTitle>
            <CardDescription>Answer a few questions and your site is ready in about five minutes.</CardDescription>
          </CardHeader>
          <div className="pb-6">{newSite}</div>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {memberships.map(({ role, site }) => {
            const origin = canonicalSiteOrigin(site, PLATFORM_DOMAIN);
            const status = STATUS[site.status];
            return (
              <li key={site.id}>
                <Card className="gap-3 py-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-6">
                    <Link href={`/sites/${site.id}`} className="font-medium underline-offset-4 hover:underline">
                      {site.slug}
                    </Link>
                    <Badge variant={status.variant}>{status.label}</Badge>
                    {site.isDemo ? <Badge variant="warning">Demo · fictional</Badge> : null}
                    <span className="text-xs text-muted-foreground">
                      {ROLE[role]} · {site.plan === "PRO" ? "Pro" : "Basic"}
                    </span>
                    <div className="ml-auto flex gap-2">
                      {site.publishedSnapshot && site.status === "ACTIVE" ? (
                        <Button asChild variant="ghost" size="sm">
                          <a href={origin} target="_blank" rel="noopener">
                            {origin.replace(/^https?:\/\//, "")}
                          </a>
                        </Button>
                      ) : null}
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/sites/${site.id}`}>Edit</Link>
                      </Button>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
