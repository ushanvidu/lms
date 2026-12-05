import { IconChevronDown } from "@/components/site/icons";

/** Native details/summary: accessible and keyboard-friendly with zero JS. */
export function FaqItem({ question, answer, open = false }: { question: string; answer: string; open?: boolean }) {
  return (
    <details className="group border-b border-line" open={open}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lead font-semibold [&::-webkit-details-marker]:hidden">
        <span>{question}</span>
        <IconChevronDown className="tp-transition shrink-0 group-open:rotate-180" />
      </summary>
      <p className="m-0 max-w-[68ch] pb-5 text-body text-muted">{answer}</p>
    </details>
  );
}
