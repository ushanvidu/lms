import type { ReactNode } from "react";
import { cn } from "@/components/site/cn";
import { HighlightedText } from "@/components/site/highlighted-text";

export type SectionTone = "default" | "alt" | "inverse";

const tones: Record<SectionTone, string> = {
  default: "bg-bg",
  alt: "bg-surface-alt",
  inverse: "tp-inverse",
};

/** A one-page section: landmark, anchor target, tone and the design's 64/96px rhythm. */
export function Section({
  id,
  tone = "default",
  labelledBy,
  className,
  children,
}: {
  id?: string;
  tone?: SectionTone;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("scroll-mt-20 py-16 sm:py-24", tones[tone], className)}>
      <div className="mx-auto w-full max-w-[1296px] px-5 sm:px-12">{children}</div>
    </section>
  );
}

/** Eyebrow + h2 + lede, as on every section of the design. */
export function SectionHeader({ id, eyebrow, title, lede, className }: { id?: string; eyebrow?: ReactNode; title: ReactNode; lede?: ReactNode; className?: string }) {
  return (
    <header className={cn("max-w-[680px]", className)}>
      {eyebrow ? <p className="tp-eyebrow mb-3 sm:mb-4">{eyebrow}</p> : null}
      <h2 id={id} className="tp-heading m-0 text-h2">
        {typeof title === "string" ? <HighlightedText text={title} /> : title}
      </h2>
      {lede ? <p className="mt-3.5 max-w-[600px] text-lead text-muted text-pretty sm:mt-[18px]">{lede}</p> : null}
    </header>
  );
}
