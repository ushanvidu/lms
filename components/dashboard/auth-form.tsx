"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { authClient } from "@/lib/auth/client";

type Mode = "sign-in" | "sign-up";

const inputClass =
  "w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-400 dark:border-neutral-700";

/**
 * Minimal phase-1 auth form. Phase 6 rebuilds the dashboard with shadcn/ui + React Hook Form.
 * Server-side validation is Better Auth's own (password length, email format).
 */
export function AuthForm({ mode, googleEnabled }: { mode: Mode; googleEnabled: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setError(null);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");
    startTransition(async () => {
      const result =
        mode === "sign-in"
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({ email, password, name });
      if (result.error) {
        setError(result.error.message ?? "Something went wrong. Please try again.");
        return;
      }
      router.replace("/");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <form action={onSubmit} className="space-y-4" noValidate={false}>
        {mode === "sign-up" ? (
          <label className="block space-y-1">
            <span className="text-sm font-medium">Your name</span>
            <input name="name" required autoComplete="name" className={inputClass} />
          </label>
        ) : null}
        <label className="block space-y-1">
          <span className="text-sm font-medium">Email</span>
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Password</span>
          <input
            name="password"
            type="password"
            required
            minLength={10}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            className={inputClass}
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        >
          {mode === "sign-in" ? "Sign in" : "Create account"}
        </button>
      </form>

      {googleEnabled ? (
        <button
          type="button"
          disabled={pending}
          className="w-full rounded-md border border-neutral-300 px-4 py-2 dark:border-neutral-700"
          onClick={() => startTransition(async () => void (await authClient.signIn.social({ provider: "google", callbackURL: "/" })))}
        >
          Continue with Google
        </button>
      ) : null}

      <p className="text-center text-sm text-neutral-500">
        {mode === "sign-in" ? (
          <>
            New here? <Link href="/sign-up" className="underline">Create an account</Link>
          </>
        ) : (
          <>
            Already have an account? <Link href="/sign-in" className="underline">Sign in</Link>
          </>
        )}
      </p>
    </div>
  );
}
