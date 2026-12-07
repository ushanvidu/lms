import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/roles";
import { listSitesForUser } from "@/lib/db/platform";
import { env } from "@/lib/env";
import { publishSiteAction } from "@/lib/actions/publish";
import { canonicalSiteOrigin } from "@/lib/tenancy/route";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { ActionForm } from "@/components/dashboard/action-form";

export default function DashboardHome() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Your sites</h1>
      <Suspense fallback={<p className="mt-6 text-neutral-500">Loading…</p>}>
        <SitesForCurrentUser />
      </Suspense>
    </main>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" });

async function SitesForCurrentUser() {
  const user = await requireUser();
  const memberships = await listSitesForUser(user.id);
  const { PLATFORM_DOMAIN } = env();

  return (
    <div className="mt-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-neutral-600 dark:text-neutral-300">
          Signed in as <strong>{user.name}</strong> ({user.email}){isSuperAdmin(user) ? " · Super admin" : null}
        </p>
        <SignOutButton />
      </div>
      {memberships.length === 0 ? (
        <p>You don&apos;t have a site yet. The onboarding wizard arrives in phase 6.</p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-md border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
          {memberships.map(({ role, site }) => {
            const origin = canonicalSiteOrigin(site, PLATFORM_DOMAIN);
            return (
              <li key={site.id} className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">
                      {site.slug}
                      {site.isDemo ? <span className="ml-2 text-xs text-amber-700">demo · fictional</span> : null}
                    </p>
                    <p className="text-sm text-neutral-500">
                      {role} · {site.plan} · {site.status}
                      {site.publishedSnapshot
                        ? ` · published v${site.publishedSnapshot.version}, ${dateFormat.format(site.publishedSnapshot.createdAt)}`
                        : " · not published yet"}
                    </p>
                    {site.customDomain ? (
                      <p className="text-sm text-neutral-500">
                        Custom domain {site.customDomain} · {site.domainStatus.toLowerCase()}
                      </p>
                    ) : null}
                  </div>
                  <a className="text-sm underline" href={origin}>
                    {origin.replace(/^https?:\/\//, "")}
                  </a>
                </div>
                <div className="flex flex-wrap items-start gap-3">
                  <ActionForm action={publishSiteAction} siteId={site.id} submitLabel="Publish" pendingLabel="Publishing…" />
                  {role === "OWNER" || isSuperAdmin(user) ? (
                    <Link href={`/sites/${site.id}/domain`} className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700">
                      Custom domain
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
