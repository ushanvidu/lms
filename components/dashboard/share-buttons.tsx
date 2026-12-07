"use client";

import { useState, useTransition } from "react";
import { CopyIcon, MessageCircleIcon, Share2Icon } from "lucide-react";
import { markShared } from "@/lib/actions/site";
import { Button } from "@/components/ui/button";

/** "Share your link": WhatsApp first (how parents talk in Sri Lanka), Facebook, or copy. */
export function ShareButtons({ siteId, url, text, disabled }: { siteId: string; url: string; text: string; disabled?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [, startTransition] = useTransition();
  const record = (channel: "whatsapp" | "facebook" | "copy") => startTransition(async () => void (await markShared(siteId, channel)));
  const message = `${text} ${url}`;

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="sm" variant="outline" aria-disabled={disabled} className={disabled ? "pointer-events-none opacity-50" : undefined}>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener" onClick={() => record("whatsapp")}>
          <MessageCircleIcon aria-hidden /> WhatsApp
        </a>
      </Button>
      <Button asChild size="sm" variant="outline" aria-disabled={disabled} className={disabled ? "pointer-events-none opacity-50" : undefined}>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener" onClick={() => record("facebook")}>
          <Share2Icon aria-hidden /> Facebook
        </a>
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={async () => {
          await navigator.clipboard.writeText(url).catch(() => undefined);
          setCopied(true);
          record("copy");
        }}
      >
        <CopyIcon aria-hidden /> {copied ? "Copied" : "Copy link"}
      </Button>
    </div>
  );
}
