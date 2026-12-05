import type { Metadata } from "next";
import { AuthForm } from "@/components/dashboard/auth-form";
import { googleSignInEnabled } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-6 py-16">
      <h1 className="mb-8 text-2xl font-semibold">Create your account</h1>
      <AuthForm mode="sign-up" googleEnabled={googleSignInEnabled} />
    </main>
  );
}
