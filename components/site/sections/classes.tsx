import type { LiveClass, SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { toClassCardProps, FEW_SEATS } from "@/lib/content/class-view";
import { buildTimetable, WEEK_ORDER } from "@/lib/content/timetable";
import { formatTimeRange, seatsLabel } from "@/lib/format";
import { lmsEnrolUrl } from "@/lib/lms/links";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { ClassCard } from "@/components/site/ui/class-card";
import { ClassBrowser, type FilterGroup } from "@/components/site/islands/class-browser";
import { IconMapPin } from "@/components/site/icons";

export function enrolTarget(c: LiveClass, ctx: SiteContext): { href: string; external: boolean } {
  const lms = lmsEnrolUrl(c);
  if (lms) return { href: lms, external: true };
  if (ctx.links.whatsapp) return { href: ctx.links.whatsapp, external: true };
  return { href: `#${SECTION_ANCHOR.CONTACT}`, external: false };
}

export function classPlace(c: LiveClass, ctx: SiteContext): string {
  const venue = ctx.data.venues.find((v) => v.id === c.venueId);
  return venue ? ctx.pick(venue.name) : ctx.pick(c.description) || ctx.t(`class.mode.${c.mode}`);
}

function Timetable({ ctx }: { ctx: SiteContext }) {
  const { t, pick } = ctx;
  const rows = buildTimetable(ctx.classes.map((c) => ({ item: c, schedule: c.schedule })));
  return (
    <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-label={t("timetable.caption")}>
      <table className="w-full min-w-[860px] table-fixed border-collapse text-small">
        <caption className="sr-only">{t("timetable.caption")}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-32 border-b border-line py-3 text-left font-semibold text-muted">
              {t("timetable.time")}
            </th>
            {WEEK_ORDER.map((d) => (
              <th key={d} scope="col" className="border-b border-line py-3 text-left font-semibold">
                <abbr title={t(`day.${d}`)} className="no-underline">
                  {t(`dayShort.${d}`)}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.band} className="align-top">
              <th scope="row" className="border-b border-line py-3 pr-3 text-left font-normal">
                <span className="block font-semibold">{t(`timetable.${row.band}`)}</span>
                <span className="tp-num block text-muted">{formatTimeRange(row.start, row.end, t)}</span>
              </th>
              {row.cells.map((cell, i) => (
                <td key={i} className="border-b border-line py-2 pr-2">
                  {cell.map(({ item: c, slot }) => {
                    const target = enrolTarget(c, ctx);
                    const full = c.status === "FULL";
                    const seats = full ? t("class.full") : seatsLabel(c.seatsLeft, t, FEW_SEATS);
                    const content = (
                      <>
                        <span className="block font-semibold">
                          {pick(c.gradeOrBatch)} · {t(`class.type.${c.type}`)}
                        </span>
                        <span className="flex items-center gap-1 text-muted">
                          <IconMapPin width={14} height={14} />
                          {c.mode === "PHYSICAL" ? (ctx.data.venues.find((v) => v.id === c.venueId)?.town ?? classPlace(c, ctx)) : t(`class.mode.${c.mode}`)}
                        </span>
                        <span className="tp-num block text-muted">{formatTimeRange(slot.start, slot.end, t)}</span>
                        {seats ? <span className="block text-muted">{seats}</span> : null}
                      </>
                    );
                    return full ? (
                      <div key={`${c.id}-${slot.start}`} className="tp-border mb-2 rounded-tag border-line p-2.5 opacity-70">
                        {content}
                      </div>
                    ) : (
                      <a key={`${c.id}-${slot.start}`} href={target.href} className="tp-border tp-transition mb-2 block rounded-tag border-line bg-surface p-2.5 no-underline hover:border-ink">
                        {content}
                        <span className="mt-1 block font-semibold underline">{t("cta.enrol")}</span>
                      </a>
                    );
                  })}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ClassesSection({ ctx }: { ctx: SiteContext }) {
  const { t, locale, data } = ctx;
  const items = ctx.classes.map((c) => {
    const target = enrolTarget(c, ctx);
    const props = toClassCardProps(
      {
        ...c,
        enrolHref: target.href,
        enrolExternal: target.external,
        detailsHref: ctx.href(`/classes/${c.slug}`),
        venueName: data.venues.find((v) => v.id === c.venueId)?.name,
      },
      locale,
      data.settings.defaultLocale,
      t,
    );
    return { id: c.id, batch: props.batch, type: c.type, mode: c.mode, card: <ClassCard {...props} /> };
  });
  const unique = <T,>(xs: T[]) => [...new Set(xs)];
  const groups: FilterGroup[] = [
    { key: "batch", label: t("filter.batch"), options: unique(items.map((i) => i.batch)).map((b) => ({ value: b, label: b })) },
    { key: "type", label: t("filter.type"), options: unique(ctx.classes.map((c) => c.type)).map((v) => ({ value: v, label: t(`class.type.${v}`) })) },
    { key: "mode", label: t("filter.mode"), options: unique(ctx.classes.map((c) => c.mode)).map((v) => ({ value: v, label: t(`class.mode.${v}`) })) },
  ];
  return (
    <Section id={SECTION_ANCHOR.CLASSES} labelledBy="classes-title">
      <div className="flex flex-col gap-8">
        <SectionHeader id="classes-title" eyebrow={t("classes.eyebrow")} title={t("classes.title")} lede={t("classes.lede")} />
        <ClassBrowser
          items={items}
          groups={groups}
          timetable={<Timetable ctx={ctx} />}
          labels={{
            all: t("filter.all"),
            showing: t("filter.showing"),
            showingOne: t("filter.showingOne"),
            none: t("filter.none"),
            reset: t("filter.reset"),
            cards: t("view.cards"),
            timetable: t("view.timetable"),
            view: t("view.label"),
            filters: t("filter.label"),
          }}
        />
      </div>
    </Section>
  );
}
