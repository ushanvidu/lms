import { formatNumber } from "@/lib/format";

export type StatItem = { value: number; suffix?: string; label: string };

/**
 * Results counters. The real number is in the HTML (crawlers, no-JS, reduced motion); a later
 * enhancement may animate from it, never from 0. data-value carries the raw number for that.
 */
export function StatList({ items }: { items: StatItem[] }) {
  if (items.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse gap-2 border-t border-line pt-5">
          <dt className="text-small text-muted">{item.label}</dt>
          <dd className="tp-heading tp-num m-0 text-stat" data-value={item.value}>
            {formatNumber(item.value)}
            {item.suffix}
          </dd>
        </div>
      ))}
    </dl>
  );
}
