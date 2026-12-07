"use client";

import { useState, useTransition } from "react";
import { Trash2Icon } from "lucide-react";
import { deleteItem } from "@/lib/actions/collections";
import { Button } from "@/components/ui/button";

/** Delete with an inline confirmation (no browser dialog). */
export function DeletePostButton({ siteId, postId }: { siteId: string; postId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  if (!confirming) {
    return (
      <Button type="button" size="icon" variant="ghost" aria-label="Delete post" onClick={() => setConfirming(true)}>
        <Trash2Icon aria-hidden />
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <Button type="button" size="sm" variant="destructive" disabled={pending} onClick={() => startTransition(async () => void (await deleteItem(siteId, "post", postId)))}>
        Delete
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(false)}>
        Keep
      </Button>
    </div>
  );
}
