import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { TestimonialCard } from "@/components/site/ui/testimonial-card";
import { IconArrowRight } from "@/components/site/icons";

/** Swipeable on phones (CSS scroll-snap, no JS), a grid on larger screens. No star ratings. */
export function TestimonialsSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick, data } = ctx;
  const google = data.settings.googleBusinessUrl;
  return (
    <Section id={SECTION_ANCHOR.TESTIMONIALS} tone="alt" labelledBy="testimonials-title">
      <div className="flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeader id="testimonials-title" eyebrow={t("testimonials.eyebrow")} title={t("testimonials.title")} />
          {google ? (
            <a href={google} rel="noopener" className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
              {t("testimonials.moreOnGoogle")}
              <IconArrowRight />
            </a>
          ) : null}
        </div>
        <ul
          tabIndex={0}
          aria-labelledby="testimonials-title"
          className="-mx-5 m-0 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0"
        >
          {data.testimonials.map((x) => (
            <li key={x.id} className="flex shrink-0 basis-[85%] snap-start sm:basis-[60%] md:basis-auto [&>*]:w-full">
              <TestimonialCard quote={pick(x.quote)} name={x.name} detail={[x.batch, x.result].filter(Boolean).join(" · ") || undefined} />
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
