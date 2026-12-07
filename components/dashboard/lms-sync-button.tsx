"use client";

import { useState, useTransition } from "react";
import { RefreshCwIcon } from "lucide-react";
import { syncClassesFromLms } from "@/lib/actions/lms";
import type { ActionResult } from "@/lib/dashboard/action-result";
import { Button } from "@/components/ui/button";

export function LmsSyncButton({ siteId }: { siteId: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <Button type="button" variant="outline" disabled={pending} onClick={() => startTransition(async () => setResult(await syncClassesFromLms(siteId)))}>
        <RefreshCwIcon className={pending ? "animate-spin" : undefined} aria-hidden /> Sync from LMS
      </Button>
      {result ? (
        <p role="status" className={result.ok ? "text-xs text-success" : "text-xs text-destructive"}>
          {result.ok ? result.message : result.error}
        </p>
      ) : null}
    </div>
  );
}
