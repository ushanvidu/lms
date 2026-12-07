"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { safeNext } from "@/lib/auth/next-path";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Reads the token from the URL fragment, removes it from the address bar and history, and spends
 * it with a POST (link previews only GET, so they can't use it up).
 */
export function WelcomeSignIn() {
  const router = useRouter();
  const [state, setState] = useState<"working" | "failed">("working");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // Strict Mode runs effects twice in development
    started.current = true;
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("t");
    const next = safeNext(params.get("next"));
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      queueMicrotask(() => setState("failed"));
      return;
    }
    void fetch("/api/auth/lms-login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        router.replace(next);
        router.refresh();
      })
      .catch(() => setState("failed"));
  }, [router]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{state === "working" ? "Signing you in…" : "This link has expired"}</CardTitle>
        <CardDescription>
          {state === "working" ? "Opening your site editor." : "Sign-in links from the LMS work once and for 10 minutes. Open TutorSites from the LMS again, or sign in with your email."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {state === "working" ? (
          <Loader2Icon className="mx-auto size-6 animate-spin text-muted-foreground" aria-hidden />
        ) : (
          <Button asChild className="w-full">
            <Link href="/sign-in">Sign in with email</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
