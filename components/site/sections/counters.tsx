import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { StatList } from "@/components/site/ui/stats";

/** Results counters. Real numbers in the HTML; no count-up from zero. */
export function CountersSection({ ctx }: { ctx: SiteContext }) {
  const items = ctx.data.profile.stats.map((s) => ({ value: s.value, suffix: s.suffix, label: ctx.pick(s.label) }));
  return (
    <section id={SECTION_ANCHOR.RESULTS_COUNTERS} aria-label={ctx.t("results.eyebrow")} className="bg-surface-alt pb-14 sm:pb-20">
      <div className="mx-auto w-full max-w-[1296px] px-5 sm:px-12">
        <StatList items={items} />
      </div>
    </section>
  );
}
