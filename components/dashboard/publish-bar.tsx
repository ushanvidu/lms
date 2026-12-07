"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2Icon, Loader2Icon, RocketIcon, UserRoundXIcon } from "lucide-react";
import { publishSiteNow } from "@/lib/actions/site";
import { stopImpersonating } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Publish: freezes the draft into a new snapshot (D7). Shows whether there is anything new to publish. */
export function PublishButton({ siteId, hasChanges, neverPublished, className }: { siteId: string; hasChanges: boolean; neverPublished: boolean; className?: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {message ? (
        <p role="status" className={cn("hidden text-sm sm:block", message.ok ? "text-success" : "text-destructive")}>
          {message.text}
        </p>
      ) : hasChanges ? (
        <p className="hidden text-sm text-muted-foreground sm:block">{neverPublished ? "Not published yet" : "Unpublished changes"}</p>
      ) : (
        <p className="hidden items-center gap-1 text-sm text-muted-foreground sm:flex">
          <CheckCircle2Icon className="size-4 text-success" aria-hidden /> Up to date
        </p>
      )}
      <Button
        type="button"
        disabled={pending || (!hasChanges && !neverPublished)}
        onClick={() =>
          startTransition(async () => {
            setMessage(null);
            const result = await publishSiteNow(siteId);
            setMessage(result.ok ? { ok: true, text: result.message ?? "Published." } : { ok: false, text: result.error });
          })
        }
      >
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <RocketIcon aria-hidden />}
        {pending ? "Publishing…" : neverPublished ? "Publish site" : "Publish"}
      </Button>
    </div>
  );
}

/** Shown while a super-admin is signed in as someone else. */
export function ImpersonationBanner({ name }: { name: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div role="status" className="flex flex-wrap items-center justify-center gap-3 bg-warning px-4 py-2 text-sm font-medium text-black">
      <span>You are signed in as {name} (impersonating). Your changes are recorded under your admin account.</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="border-black/30 bg-transparent text-black hover:bg-black/10"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await stopImpersonating();
            router.push("/admin");
            router.refresh();
          })
        }
      >
        <UserRoundXIcon aria-hidden /> Stop impersonating
      </Button>
    </div>
  );
}
