import type { Metadata } from "next";
import { AuthForm } from "@/components/dashboard/auth-form";
import { googleSignInEnabled } from "@/lib/auth/server";
import { env, platformOrigins } from "@/lib/env";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
      <p className="mb-6 text-center text-sm font-semibold">TutorSites</p>
      <AuthForm mode="sign-up" googleEnabled={googleSignInEnabled} />
      <p className="mt-4 text-center text-xs text-muted-foreground">
        By creating an account you agree to how we handle data in our{" "}
        <a href={`${platformOrigins(env().PLATFORM_DOMAIN).marketing}/privacy`} className="underline underline-offset-4">
          privacy policy
        </a>
        .
      </p>
    </main>
  );
}
