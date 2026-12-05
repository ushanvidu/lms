import type { ReactNode } from "react";
import { cn } from "@/components/site/cn";

export type TagVariant = "outline" | "solid" | "accent";

const variants: Record<TagVariant, string> = {
  outline: "tp-border border-line-strong text-ink",
  solid: "tp-border border-primary bg-primary text-on-primary",
  accent: "tp-border border-accent bg-accent text-on-accent",
};

/** Small label: batch, class type, mode, "Verified". Not interactive. */
export function Tag({ variant = "outline", children, className }: { variant?: TagVariant; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex min-h-7 items-center gap-1.5 whitespace-nowrap rounded-tag px-3 text-[0.8125rem] font-semibold", variants[variant], className)}>
      {children}
    </span>
  );
}
