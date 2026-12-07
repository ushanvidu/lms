import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/roles";
import { adminListSites } from "@/lib/db/platform";
import { env } from "@/lib/env";
import { canonicalSiteOrigin } from "@/lib/tenancy/route";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { TopBar, TopBarFallback } from "@/components/dashboard/top-bar";
import { AdminSiteActions } from "@/components/dashboard/admin-site-actions";

export const metadata: Metadata = { title: "Admin" };

/** Super-admin console: every site, searchable by slug, domain or owner; suspend, change plan, impersonate. */
export default function AdminPage({ searchParams }: PageProps<"/dashboard/admin">) {
  return (
    <>
      <Suspense fallback={<TopBarFallback />}>
        <TopBar />
      </Suspense>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <Suspense fallback={<PageSkeleton />}>
          <Sites searchParams={searchParams} />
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

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Colombo" });

async function Sites({ searchParams }: Pick<PageProps<"/dashboard/admin">, "searchParams">) {
  const session = await getSession();
  // Not a super-admin (or acting as someone else): the page doesn't exist for them.
  if (!session || !isSuperAdmin(session.user) || session.session.impersonatedBy) notFound();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const page = Math.max(0, Math.min(1000, Number.parseInt(typeof sp.page === "string" ? sp.page : "0", 10) || 0));
  const { total, pageSize, sites } = await adminListSites(q, page);
  const { PLATFORM_DOMAIN } = env();
  const pageHref = (p: number) => `/admin?${new URLSearchParams({ ...(q ? { q } : {}), ...(p ? { page: String(p) } : {}) })}`;

  return (
    <>
      <PageHeader title="All sites" description={`${total} site${total === 1 ? "" : "s"}${q ? ` matching “${q}”` : ""}.`} />
      <form role="search" action="/admin" className="mb-4 flex max-w-md gap-2">
        <label htmlFor="q" className="sr-only">
          Search sites
        </label>
        <Input id="q" name="q" defaultValue={q} placeholder="Slug, domain, owner name or email" />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Site</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Published</TableHead>
              <TableHead className="text-right">Plan and actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sites.map((s) => {
              const owner = s.memberships[0]?.user ?? null;
              const status = STATUS[s.status];
              return (
                <TableRow key={s.id}>
                  <TableCell>
                    <Link href={`/sites/${s.id}`} className="font-medium underline-offset-4 hover:underline">
                      {s.slug}
                    </Link>
                    {s.isDemo ? <span className="ml-2 text-xs text-muted-foreground">demo</span> : null}
                    <a href={canonicalSiteOrigin(s, PLATFORM_DOMAIN)} target="_blank" rel="noopener" className="block text-xs text-muted-foreground hover:underline">
                      {s.customDomain && s.domainStatus === "VERIFIED" ? s.customDomain : `${s.slug}.${PLATFORM_DOMAIN}`}
                    </a>
                  </TableCell>
                  <TableCell>
                    {owner ? (
                      <>
                        <span className="block">{owner.name}</span>
                        <span className="block text-xs text-muted-foreground">{owner.email}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">No owner</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{s.publishedSnapshot ? `v${s.publishedSnapshot.version}, ${dateFormat.format(s.publishedSnapshot.createdAt)}` : "Never"}</TableCell>
                  <TableCell>
                    <AdminSiteActions
                      siteId={s.id}
                      slug={s.slug}
                      plan={s.plan}
                      suspended={s.status === "SUSPENDED"}
                      owner={owner && owner.role !== "admin" ? { id: owner.id, name: owner.name || owner.email } : null}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {total > pageSize ? (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
          {page > 0 ? <Link href={pageHref(page - 1)}>← Newer</Link> : <span />}
          <span className="text-muted-foreground">
            Page {page + 1} of {Math.ceil(total / pageSize)}
          </span>
          {(page + 1) * pageSize < total ? <Link href={pageHref(page + 1)}>Older →</Link> : <span />}
        </nav>
      ) : null}
    </>
  );
}
