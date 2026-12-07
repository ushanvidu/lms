import { Suspense } from "react";
import Link from "next/link";
import { ExternalLinkIcon } from "lucide-react";
import { pageContext, siteSummary } from "@/lib/dashboard/queries";
import { getSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { canonicalSiteOrigin } from "@/lib/tenancy/route";
import { Badge } from "@/components/ui/badge";
import { SiteNav } from "@/components/dashboard/site-nav";
import { PreviewPane } from "@/components/dashboard/preview-pane";
import { ImpersonationBanner, PublishButton } from "@/components/dashboard/publish-bar";

/**
 * The site workspace: header with Publish, editor navigation, the editor page, and the live
 * draft preview beside it on wide screens. Everything that reads the session renders inside
 * <Suspense> (Cache Components); the shell around it is static.
 */
export default function SiteLayout({ children, params }: LayoutProps<"/dashboard/sites/[siteId]">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Suspense fallback={<div className="h-14 border-b" />}>
        <SiteHeader params={params} />
      </Suspense>
      <div className="grid flex-1 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_minmax(360px,30vw)]">
        <Suspense fallback={<div className="border-b lg:border-r" />}>
          <Nav params={params} />
        </Suspense>
        <main id="main" className="min-w-0 px-4 py-6 sm:px-8 lg:py-8">
          <div className="mx-auto max-w-3xl">{children}</div>
        </main>
        <aside aria-label="Preview" className="hidden border-l xl:block">
          <div className="sticky top-14 h-[calc(100dvh-3.5rem)]">
            <Suspense fallback={null}>
              <Preview params={params} />
            </Suspense>
          </div>
        </aside>
      </div>
    </div>
  );
}

type Params = LayoutProps<"/dashboard/sites/[siteId]">["params"];

const STATUS: Record<"DRAFT" | "ACTIVE" | "SUSPENDED", { label: string; variant: "secondary" | "success" | "destructive" }> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  ACTIVE: { label: "Live", variant: "success" },
  SUSPENDED: { label: "Suspended", variant: "destructive" },
};

async function SiteHeader({ params }: { params: Params }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const [site, session] = await Promise.all([siteSummary(ctx.db, siteId), getSession()]);
  const status = STATUS[site.status];
  const liveUrl = site.publishedSnapshot && site.status === "ACTIVE" ? canonicalSiteOrigin(site, env().PLATFORM_DOMAIN) : null;

  return (
    <>
      {ctx.actor.impersonatorId && session ? <ImpersonationBanner name={session.user.name || session.user.email} /> : null}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
        <Link href="/" className="text-sm font-semibold">
          TutorSites
        </Link>
        <span className="text-muted-foreground" aria-hidden>
          /
        </span>
        <p className="truncate text-sm font-medium">{site.slug}</p>
        <Badge variant={status.variant}>{status.label}</Badge>
        {site.isDemo ? <Badge variant="warning">Demo · fictional</Badge> : null}
        <div className="ml-auto flex items-center gap-2">
          {liveUrl ? (
            <a href={liveUrl} target="_blank" rel="noopener" className="hidden items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:flex">
              View site <ExternalLinkIcon className="size-3.5" aria-hidden />
            </a>
          ) : null}
          <PublishButton siteId={siteId} hasChanges={site.hasUnpublishedChanges} neverPublished={!site.publishedSnapshot} />
        </div>
      </header>
    </>
  );
}

async function Nav({ params }: { params: Params }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  const newLeads = await ctx.db.lead.count({ where: { status: "NEW" } });
  return <SiteNav siteId={siteId} isOwner={ctx.actor.role !== "EDITOR"} newLeads={newLeads} />;
}

async function Preview({ params }: { params: Params }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId);
  // Newest change of any kind (edits, posts, publish): a new value reloads the iframe.
  const last = await ctx.db.auditLog.findFirst({ orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  return <PreviewPane src={`/sites/${siteId}/preview?path=/`} revision={last?.createdAt.toISOString() ?? "0"} />;
}
