import { Card } from "@/components/site/ui/card";

/**
 * A student's or parent's words. No star ratings: the teacher's own testimonials must not be
 * marked up as reviews (brief, phase 5).
 */
export function TestimonialCard({ quote, name, detail }: { quote: string; name: string; detail?: string }) {
  return (
    <Card as="figure" className="m-0 flex flex-col gap-5 p-6 sm:p-7">
      <blockquote className="m-0 text-lead text-pretty">
        <p className="m-0">“{quote}”</p>
      </blockquote>
      <figcaption className="mt-auto border-t border-line pt-4">
        <span className="block font-semibold">{name}</span>
        {detail ? <span className="block text-small text-muted">{detail}</span> : null}
      </figcaption>
    </Card>
  );
}
