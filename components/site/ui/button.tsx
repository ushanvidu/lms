import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/components/site/cn";

export type ButtonVariant = "accent" | "primary" | "outline" | "ghost";
export type ButtonSize = "md" | "sm";

const base =
  "tp-transition inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-control border-[1.5px] font-semibold leading-none no-underline select-none disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<ButtonVariant, string> = {
  // The call to action (Enrol). Border falls back to a contrasting colour if the accent blends in.
  accent: "bg-accent text-on-accent border-accent-border hover:bg-accent-hover",
  primary: "bg-primary text-on-primary border-primary hover:opacity-90",
  outline: "bg-transparent text-ink border-line-strong hover:border-ink",
  ghost: "bg-transparent text-ink border-transparent hover:bg-tint",
};

// 48px desktop / 52px mobile on the design; 44px minimum for every tap target.
const sizes: Record<ButtonSize, string> = {
  md: "min-h-[52px] px-5 text-body sm:min-h-12 sm:px-[22px]",
  sm: "min-h-11 px-[18px] text-[0.9375rem]",
};

export function buttonClasses(variant: ButtonVariant = "accent", size: ButtonSize = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; icon?: ReactNode; children: ReactNode };

/** A link styled as a button: Enrol, WhatsApp, Call. Most CTAs are links. */
export function ButtonLink({ variant, size, icon, children, className, ...props }: Common & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={buttonClasses(variant, size, className)} {...props}>
      {icon}
      {children}
    </a>
  );
}

export function Button({ variant, size, icon, children, className, type = "button", ...props }: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...props}>
      {icon}
      {children}
    </button>
  );
}
