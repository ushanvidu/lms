import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, type AuthSession } from "@/lib/auth/server";

/**
 * Data Access Layer for the signed-in user. Reads request headers, so callers must render
 * inside <Suspense> (Cache Components): see docs/architecture.md and the Next auth guide.
 */
export async function getSession(): Promise<AuthSession | null> {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session;
}

export async function requireUser(): Promise<AuthSession["user"]> {
  return (await requireSession()).user;
}
