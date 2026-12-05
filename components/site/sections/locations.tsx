import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { WEEK_ORDER } from "@/lib/content/timetable";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { Card } from "@/components/site/ui/card";
import { IconArrowRight, IconMapPin, IconGlobe } from "@/components/site/icons";

/** Venue cards with a Google Maps link (no heavy map embed). */
export function LocationsSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick, data, classes } = ctx;
  const days = (filter: (c: (typeof classes)[number]) => boolean) =>
    WEEK_ORDER.filter((d) => classes.some((c) => filter(c) && c.schedule.some((s) => s.day === d)))
      .map((d) => t(`day.${d}`))
      .join(" · ");
  const online = classes.some((c) => c.mode !== "PHYSICAL");
  return (
    <Section id={SECTION_ANCHOR.LOCATIONS} labelledBy="locations-title">
      <div className="flex flex-col gap-8">
        <SectionHeader id="locations-title" eyebrow={t("locations.eyebrow")} title={t("locations.title")} />
        <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
          {data.venues.map((v) => {
            const map = v.mapUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([pick(v.address), v.town].filter(Boolean).join(", "))}`;
            const when = days((c) => c.venueId === v.id);
            return (
              <li key={v.id} className="flex [&>*]:w-full">
                <Card className="flex flex-col gap-2 p-6">
                  <h3 className="tp-heading m-0 flex items-center gap-2 text-h3">
                    <IconMapPin />
                    {pick(v.name)}
                  </h3>
                  {v.address ? <p className="m-0 text-muted">{pick(v.address)}</p> : null}
                  {when ? <p className="m-0 text-small">{when}</p> : null}
                  <a href={map} rel="noopener" className="mt-auto inline-flex min-h-11 items-center gap-2 pt-2 font-semibold underline-offset-4 hover:underline">
                    {t("cta.directions")}
                    <IconArrowRight />
                  </a>
                </Card>
              </li>
            );
          })}
          {online ? (
            <li className="flex [&>*]:w-full">
              <Card className="flex flex-col gap-2 p-6">
                <h3 className="tp-heading m-0 flex items-center gap-2 text-h3">
                  <IconGlobe />
                  {t("locations.online")}
                </h3>
                <p className="m-0 text-muted">{t("locations.onlineBody")}</p>
                <p className="m-0 text-small">{days((c) => c.mode !== "PHYSICAL")}</p>
              </Card>
            </li>
          ) : null}
        </ul>
      </div>
    </Section>
  );
}
