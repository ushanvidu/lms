"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { impersonateOwner, setSitePlan, setSiteSuspended } from "@/lib/actions/admin";
import type { ActionResult } from "@/lib/dashboard/action-result";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";

/** Plan, suspend/restore and "sign in as owner" for one row of the admin table. */
export function AdminSiteActions({ siteId, slug, plan, suspended, owner }: { siteId: string; slug: string; plan: "BASIC" | "PRO"; suspended: boolean; owner: { id: string; name: string } | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<ActionResult | null>(null);
  const run = (fn: () => Promise<ActionResult>, after?: () => void) =>
    startTransition(async () => {
      const result = await fn();
      setMessage(result);
      if (result.ok) after?.();
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <label className="sr-only" htmlFor={`plan-${siteId}`}>
        Plan for {slug}
      </label>
      <NativeSelect id={`plan-${siteId}`} defaultValue={plan} disabled={pending} className="h-8 w-24" onChange={(e) => run(() => setSitePlan(siteId, e.target.value))}>
        <option value="BASIC">Basic</option>
        <option value="PRO">Pro</option>
      </NativeSelect>
      {suspended ? (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setSiteSuspended(siteId, false))}>
          Restore
        </Button>
      ) : confirming ? (
        <>
          <Button size="sm" variant="destructive" disabled={pending} onClick={() => run(() => setSiteSuspended(siteId, true), () => setConfirming(false))}>
            Suspend {slug}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </>
      ) : (
        <Button size="sm" variant="outline" className="text-destructive" disabled={pending} onClick={() => setConfirming(true)}>
          Suspend
        </Button>
      )}
      {owner ? (
        <Button size="sm" variant="secondary" disabled={pending} title={`Sign in as ${owner.name}`} onClick={() => run(() => impersonateOwner(siteId, owner.id), () => router.push(`/sites/${siteId}`))}>
          Impersonate
        </Button>
      ) : null}
      {message ? (
        <p role="status" className={message.ok ? "w-full text-right text-xs text-success" : "w-full text-right text-xs text-destructive"}>
          {message.ok ? message.message : message.error}
        </p>
      ) : null}
    </div>
  );
}
