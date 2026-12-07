"use client";

import { useTransition } from "react";
import { setLeadStatus } from "@/lib/actions/site";
import { Button } from "@/components/ui/button";

export function LeadActions({ siteId, leadId, status }: { siteId: string; leadId: string; status: "NEW" | "READ" | "ARCHIVED" }) {
  const [pending, startTransition] = useTransition();
  const set = (next: "NEW" | "READ" | "ARCHIVED") => startTransition(async () => void (await setLeadStatus(siteId, leadId, next)));
  return (
    <div className="flex flex-wrap gap-2">
      {status === "NEW" ? (
        <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => set("READ")}>
          Mark as read
        </Button>
      ) : null}
      {status === "READ" ? (
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => set("NEW")}>
          Mark as new
        </Button>
      ) : null}
      {status === "ARCHIVED" ? (
        <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => set("READ")}>
          Move to inbox
        </Button>
      ) : (
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => set("ARCHIVED")}>
          Archive
        </Button>
      )}
    </div>
  );
}
