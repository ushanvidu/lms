import type { Metadata } from "next";
import { AuthForm } from "@/components/dashboard/auth-form";
import { googleSignInEnabled } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-6 py-16">
      <h1 className="mb-8 text-2xl font-semibold">Sign in</h1>
      <AuthForm mode="sign-in" googleEnabled={googleSignInEnabled} />
    </main>
  );
}
