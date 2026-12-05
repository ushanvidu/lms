import type { ElementType, ReactNode } from "react";
import { cn } from "@/components/site/cn";

export function Card({ as: As = "div", className, children }: { as?: ElementType; className?: string; children: ReactNode }) {
  return <As className={cn("tp-border rounded-card border-line bg-surface shadow-card", className)}>{children}</As>;
}
