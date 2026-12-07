import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/roles";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { ImpersonationBanner } from "@/components/dashboard/publish-bar";

/** Header for the pages outside a site (site list, new site, super-admin). Render inside <Suspense>. */
export async function TopBar() {
  const session = await getSession();
  const impersonating = Boolean(session?.session.impersonatedBy);
  return (
    <>
      {impersonating && session ? <ImpersonationBanner name={session.user.name || session.user.email} /> : null}
      <header className="flex h-14 items-center gap-4 border-b px-4 sm:px-6">
        <Link href="/" className="text-sm font-semibold">
          TutorSites
        </Link>
        <nav aria-label="Dashboard" className="flex gap-3 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Sites
          </Link>
          {session && isSuperAdmin(session.user) && !impersonating ? (
            <Link href="/admin" className="hover:text-foreground">
              Admin
            </Link>
          ) : null}
        </nav>
        {session ? (
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm text-muted-foreground sm:inline">{session.user.name || session.user.email}</span>
            <SignOutButton />
          </div>
        ) : null}
      </header>
    </>
  );
}

export function TopBarFallback() {
  return <div className="h-14 border-b" />;
}
