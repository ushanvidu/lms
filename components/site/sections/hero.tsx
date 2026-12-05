import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { HighlightedText } from "@/components/site/highlighted-text";
import { ButtonLink } from "@/components/site/ui/button";
import { Tag } from "@/components/site/ui/tag";
import { IconArrowRight, IconMapPin, IconWhatsApp } from "@/components/site/icons";
import Image from "next/image";

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** The page's only <h1>: the teacher's headline, with *marked* words highlighted. */
export function HeroSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick, data, classes } = ctx;
  const p = data.profile;
  const headline = pick(p.headline) || `${ctx.teacherName}${data.settings.subjects[0] ? ` · ${pick(data.settings.subjects[0])}` : ""}`;
  const firstBatch = classes[0] ? pick(classes[0].gradeOrBatch) : "";
  const places = [
    ...new Set(classes.filter((c) => c.mode !== "ONLINE").map((c) => data.venues.find((v) => v.id === c.venueId)?.town).filter(Boolean)),
    ...(classes.some((c) => c.mode !== "PHYSICAL") ? [t("locations.online")] : []),
  ];
  const portrait = p.portrait;
  return (
    <section id={SECTION_ANCHOR.HERO} aria-labelledby="hero-title" className="scroll-mt-20 bg-surface-alt pb-14 pt-10 sm:pb-20 sm:pt-16">
      <div className={`mx-auto grid w-full max-w-[1296px] items-center gap-10 px-5 sm:px-12 ${portrait ? "lg:grid-cols-[1.25fr_1fr]" : ""}`}>
        <div className="flex min-w-0 flex-col items-start gap-6">
          {p.heroBadge ? <Tag variant="accent">{pick(p.heroBadge)}</Tag> : null}
          <h1 id="hero-title" className="tp-heading tp-rise m-0 max-w-[20ch] text-display">
            <HighlightedText text={headline} />
          </h1>
          <p className="m-0 max-w-[60ch] text-lead text-muted">
            <span className="font-semibold text-ink">{ctx.teacherName}</span>
            {p.qualifications.length ? ` · ${p.qualifications.map(pick).join(" · ")}` : ""}
          </p>
          <div className="flex flex-wrap gap-3">
            {classes.length ? (
              <ButtonLink href={`#${SECTION_ANCHOR.CLASSES}`} icon={null}>
                {firstBatch ? t("cta.enrolBatch", { batch: firstBatch }) : t("cta.enrol")}
                <IconArrowRight />
              </ButtonLink>
            ) : null}
            {ctx.links.whatsapp ? (
              <ButtonLink href={ctx.links.whatsapp} variant="outline" icon={<IconWhatsApp />} rel="noopener">
                {t("cta.whatsapp")}
              </ButtonLink>
            ) : null}
          </div>
          {places.length ? (
            <p className="m-0 flex items-center gap-2 text-small text-muted">
              <IconMapPin />
              {places.join(" · ")}
            </p>
          ) : null}
        </div>
        {portrait ? (
          <Image
            src={portrait.src}
            width={portrait.width}
            height={portrait.height}
            alt={pick(portrait.alt) || ctx.teacherName}
            priority
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="aspect-[4/3] h-auto w-full rounded-card object-cover shadow-raised lg:aspect-[4/5]"
            {...(portrait.blurDataUrl ? { placeholder: "blur" as const, blurDataURL: portrait.blurDataUrl } : {})}
          />
        ) : null}
      </div>
    </section>
  );
}
