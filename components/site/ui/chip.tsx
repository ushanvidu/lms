import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/components/site/cn";

/**
 * Toggle chip for filters (batch, type, mode, year). Server-rendered with its pressed state;
 * the class filter island (phase 3) is the only client code that flips aria-pressed.
 */
export function Chip({ pressed = false, children, className, ...props }: { pressed?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        "tp-transition tp-border inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-control px-[18px] text-[0.9375rem] font-medium",
        "border-line-strong bg-transparent text-ink hover:bg-tint",
        "aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
