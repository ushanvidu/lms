import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/roles";
import { listSitesForUser } from "@/lib/db/platform";
import { env, platformOrigins } from "@/lib/env";
import { SignOutButton } from "@/components/dashboard/sign-out-button";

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

async function SitesForCurrentUser() {
  const user = await requireUser();
  const memberships = await listSitesForUser(user.id);
  const origins = platformOrigins(env().PLATFORM_DOMAIN);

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
          {memberships.map(({ role, site }) => (
            <li key={site.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-medium">
                  {site.slug}
                  {site.isDemo ? <span className="ml-2 text-xs text-amber-700">demo · fictional</span> : null}
                </p>
                <p className="text-sm text-neutral-500">
                  {role} · {site.plan} · {site.status}
                </p>
              </div>
              <a className="text-sm underline" href={origins.site(site.slug)}>
                {origins.site(site.slug).replace(/^https?:\/\//, "")}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
