import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { themeRootProps } from "@/components/site/theme-root";
import { ButtonLink, Button } from "@/components/site/ui/button";
import { Card } from "@/components/site/ui/card";
import { Chip } from "@/components/site/ui/chip";
import { ClassCard } from "@/components/site/ui/class-card";
import { FaqItem } from "@/components/site/ui/faq-item";
import { Highlight } from "@/components/site/ui/highlight";
import { LanguageSwitch } from "@/components/site/ui/language-switch";
import { MobileActionBar } from "@/components/site/ui/mobile-action-bar";
import { Notice } from "@/components/site/ui/notice";
import { ResultCard } from "@/components/site/ui/result-card";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { StatList } from "@/components/site/ui/stats";
import { Tag } from "@/components/site/ui/tag";
import { TestimonialCard } from "@/components/site/ui/testimonial-card";
import { IconPhone, IconWhatsApp } from "@/components/site/icons";
import { toClassCardProps } from "@/lib/content/class-view";
import { createCopy, type CopyOverrides } from "@/lib/i18n/copy";
import { pickLocalized } from "@/lib/i18n/localized";
import type { Locale } from "@/lib/i18n/locales";
import { devPagesEnabled, env } from "@/lib/env";
import { contrastRatio } from "@/lib/theme/color";
import { FONT_PAIRS } from "@/lib/theme/font-pairs";
import { PRESETS } from "@/lib/theme/presets";
import { resolveTheme, type ResolvedTheme } from "@/lib/theme/resolve";
import { THEME_IDS, type ColorTokens } from "@/lib/theme/tokens";
import { DEMO_SITES } from "@/prisma/seed/demo-sites";

export const metadata: Metadata = { title: "Theme gallery" };

// Fictional seed content (prisma/seed/demo-sites.ts): an English site and a Sinhala site.
const [englishDemo, sinhalaDemo] = DEMO_SITES;

function venueName(site: (typeof DEMO_SITES)[number], key?: string) {
  return site.venues.find((v) => v.key === key)?.name;
}

function ColorSwatches({ colors }: { colors: ColorTokens }) {
  const pairs: [string, string, string][] = [
    ["bg", colors.bg, colors.text],
    ["surface", colors.surface, colors.text],
    ["primary", colors.primary, colors.onPrimary],
    ["accent", colors.accent, colors.onAccent],
    ["inverse", colors.inverse, colors.onInverse],
  ];
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-5">
      {pairs.map(([name, bg, fg]) => (
        <li key={name} className="tp-border rounded-tag border-line px-3 py-2 text-small" style={{ background: bg, color: fg }}>
          <span className="block font-semibold">{name}</span>
          <span className="tp-num">
            {bg} · {contrastRatio(bg, fg).toFixed(1)}:1
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Every component in one theme, with English content plus Sinhala and Tamil samples. */
function ThemeShowcase({ theme, title, overrides }: { theme: ResolvedTheme; title: string; overrides?: CopyOverrides }) {
  const locale: Locale = "en";
  const t = createCopy(locale, overrides);
  const tSi = createCopy("si", overrides);
  const tTa = createCopy("ta", overrides);
  const en = (v: unknown) => pickLocalized(v, "en");
  const classes = englishDemo.classes.slice(0, 3).map((c) =>
    toClassCardProps({ ...c, enrolHref: "#enrol", venueName: venueName(englishDemo, c.venueKey) }, "en", "en", t),
  );
  const sinhalaClass = sinhalaDemo.classes[0];
  const tamilClass = toClassCardProps(
    {
      subject: { ta: "இணைந்த கணிதம்" },
      gradeOrBatch: { ta: "2027 உ/த" },
      syllabus: "LOCAL",
      medium: "TA",
      type: "THEORY",
      mode: "ONLINE",
      schedule: [{ day: 3, start: "18:30", end: "21:30" }],
      feeLkr: 3000,
      seatsLeft: 6,
      enrolHref: "#enrol",
      description: { ta: "Zoom நேரலை · LMS இல் பதிவுகள்" },
    },
    "ta",
    "ta",
    tTa,
  );

  return (
    <div {...themeRootProps(theme, locale, "border-b-8 border-line")}>
      <Notice>{t("demo.notice")}</Notice>

      <Section labelledBy={`${theme.preset.id}-${theme.colorwayId}-title`}>
        <div className="flex flex-col gap-6">
          <div>
            <p className="tp-eyebrow mb-2">
              {theme.preset.name} · {theme.colorwayId} · {theme.fontPair.name} · {theme.preset.mode}
            </p>
            <h2 id={`${theme.preset.id}-${theme.colorwayId}-title`} className="tp-heading m-0 text-h2">
              {title}
            </h2>
            <p className="mt-2 max-w-[60ch] text-muted">{theme.preset.description}</p>
          </div>
          <ColorSwatches colors={theme.colors} />
          {theme.warnings.length ? (
            <ul className="m-0 list-disc pl-5 text-small">
              {theme.warnings.map((w) => (
                <li key={w.code}>
                  <strong>{w.code}</strong>: {w.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Section>

      {/* Hero sample */}
      <Section tone="alt">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Tag variant="accent">{en(englishDemo.profile.heroBadge)}</Tag>
            <LanguageSwitch
              current="en"
              label={t("lang.label")}
              links={[
                { locale: "en", href: "#" },
                { locale: "si", href: "#" },
                { locale: "ta", href: "#" },
              ]}
            />
          </div>
          <p className="tp-heading tp-rise m-0 max-w-[16ch] text-display">
            A/L Combined Mathematics, <Highlight>mastered</Highlight> step by step.
          </p>
          <p className="m-0 max-w-[60ch] text-lead text-muted">{en(englishDemo.profile.qualifications[0])} · 12 years teaching in Sinhala and English medium</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="#enrol" variant="accent">
              {t("cta.enrolBatch", { batch: "2027 A/L" })}
            </ButtonLink>
            <ButtonLink href="#whatsapp" variant="outline" icon={<IconWhatsApp />}>
              {t("cta.whatsapp")}
            </ButtonLink>
            <ButtonLink href="#call" variant="ghost" icon={<IconPhone />}>
              {t("cta.call")}
            </ButtonLink>
            <Button variant="primary" size="sm">
              {t("header.lmsLogin")}
            </Button>
            <Button variant="outline" size="sm" disabled>
              Disabled
            </Button>
          </div>
          <StatList items={englishDemo.profile.stats.map((s) => ({ value: s.value, suffix: s.suffix, label: en(s.label) }))} />
        </div>
      </Section>

      {/* Classes */}
      <Section>
        <div className="flex flex-col gap-8">
          <SectionHeader eyebrow={t("classes.eyebrow")} title={t("classes.title")} lede="Six classes this year, in two halls and online. Seats are limited in every hall." />
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("filter.batch")}>
            <Chip pressed>{t("filter.all")}</Chip>
            <Chip>2027 A/L</Chip>
            <Chip>2026 A/L</Chip>
            <Tag>{t("class.type.THEORY")}</Tag>
            <Tag variant="solid">{t("class.mode.ONLINE")}</Tag>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {classes.map((c) => (
              <ClassCard key={c.schedule.join()} {...c} />
            ))}
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div lang="si">
              <ClassCard
                {...toClassCardProps(
                  { ...sinhalaClass, enrolHref: "#enrol", venueName: venueName(sinhalaDemo, sinhalaClass.venueKey) },
                  "si",
                  "si",
                  tSi,
                )}
              />
            </div>
            <div lang="ta">
              <ClassCard {...tamilClass} />
            </div>
          </div>
        </div>
      </Section>

      {/* Results on the inverse band */}
      <Section tone="inverse">
        <div className="flex flex-col gap-8">
          <SectionHeader eyebrow={t("results.eyebrow")} title={<>31 island rankers. <Highlight>1,400+</Highlight> A passes.</>} lede="Every result is checked by the teacher against the official results sheet." />
          <div className="flex flex-wrap gap-2">
            <Chip pressed>2025</Chip>
            <Chip>2024</Chip>
            <Chip>{t("result.allYears")}</Chip>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {englishDemo.results.slice(0, 3).map((r) => (
              <ResultCard
                key={r.studentName}
                rank={r.rank ? String(r.rank) : undefined}
                rankLabel={`${t(r.rankType === "ISLAND" ? "result.islandRank" : "result.districtRank")} · ${r.year}`}
                studentName={r.studentName}
                school={r.school}
                facts={[
                  ...(r.zScore ? [{ label: t("result.zScore"), value: r.zScore }] : []),
                  ...(r.grade ? [{ label: t("result.grade"), value: r.grade }] : []),
                ]}
                verifiedLabel={r.verified ? t("result.verified") : undefined}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="#enrol" variant="accent">
              {t("cta.enrol")}
            </ButtonLink>
            <ButtonLink href="#whatsapp" variant="outline">
              {t("cta.whatsapp")}
            </ButtonLink>
          </div>
        </div>
      </Section>

      {/* Testimonials, FAQ, Sinhala + Tamil headings, mobile bar */}
      <Section tone="alt">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <SectionHeader eyebrow={t("testimonials.eyebrow")} title="Students and parents" />
            {englishDemo.testimonials.slice(0, 2).map((x) => (
              <TestimonialCard key={x.name} quote={en(x.quote)} name={x.name} detail={[x.batch, x.result].filter(Boolean).join(" · ")} />
            ))}
          </div>
          <div className="flex flex-col gap-5">
            <SectionHeader eyebrow={t("faq.eyebrow")} title="FAQ" />
            <div>
              {englishDemo.faqs.map((f, i) => (
                <FaqItem key={en(f.question)} question={en(f.question)} answer={en(f.answer)} open={i === 0} />
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-2">
          <Card className="p-6" as="div">
            <div lang="si" className="flex flex-col gap-4">
              <SectionHeader eyebrow={tSi("classes.eyebrow")} title={<>5 ශ්‍රේණිය ශිෂ්‍යත්වයට <Highlight>විශ්වාසයෙන්</Highlight> සූදානම් වෙමු.</>} lede={pickLocalized(sinhalaDemo.profile.bio, "si")} />
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="#enrol">{tSi("cta.enrol")}</ButtonLink>
                <ButtonLink href="#whatsapp" variant="outline" icon={<IconWhatsApp />}>
                  {tSi("cta.whatsapp")}
                </ButtonLink>
              </div>
            </div>
          </Card>
          <Card className="p-6" as="div">
            <div lang="ta" className="flex flex-col gap-4">
              <SectionHeader eyebrow={tTa("classes.eyebrow")} title={<>இணைந்த கணிதம், <Highlight>படிப்படியாக</Highlight>.</>} lede={tTa("demo.notice")} />
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="#enrol">{tTa("cta.enrol")}</ButtonLink>
                <ButtonLink href="#call" variant="outline" icon={<IconPhone />}>
                  {tTa("cta.call")}
                </ButtonLink>
              </div>
            </div>
          </Card>
        </div>
        <div className="mx-auto mt-10 max-w-[390px] overflow-hidden rounded-card">
          <MobileActionBar
            fixed={false}
            whatsappHref="#whatsapp"
            callHref="#call"
            enrolHref="#enrol"
            labels={{ whatsapp: t("mobileBar.whatsapp"), call: t("mobileBar.call"), enrol: t("mobileBar.enrol"), nav: t("mobileBar.label") }}
          />
        </div>
      </Section>
    </div>
  );
}

/** The other curated colourways of a preset, as small previews. */
function ColorwayStrip({ presetId }: { presetId: (typeof THEME_IDS)[number] }) {
  const t = createCopy("en");
  return (
    <div className="grid gap-4 p-5 sm:grid-cols-3 sm:px-12">
      {PRESETS[presetId].colorways.map((cw) => {
        const theme = resolveTheme({ preset: presetId, colorway: cw.id });
        return (
          <div key={cw.id} {...themeRootProps(theme, "en", "tp-border rounded-card border-line p-5")}>
            <p className="tp-heading m-0 text-h3">{cw.name}</p>
            <p className="mb-4 mt-1 text-small text-muted">
              {PRESETS[presetId].name} · {cw.id}
            </p>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="#enrol" size="sm">
                {t("cta.enrol")}
              </ButtonLink>
              <Tag variant="solid">2027 A/L</Tag>
              <Tag>{t("class.type.REVISION")}</Tag>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ThemeGalleryPage() {
  if (!devPagesEnabled(env())) notFound();

  const overrideExample: CopyOverrides = {
    "cta.enrol": { en: "Register now", si: "දැන්ම ලියාපදිංචි වන්න" },
    "cta.enrolClass": { en: "Book a seat" },
    "classes.title": { en: "Pick your batch." },
  };

  return (
    <main className="font-[system-ui]">
      <header className="mx-auto max-w-[1296px] px-5 py-10 sm:px-12">
        <h1 className="m-0 text-3xl font-semibold">TutorSites theme gallery</h1>
        <p className="mt-2 max-w-[70ch] text-base">
          Every site component in every preset, its curated colourways, a custom colour scheme, copy overrides, and Sinhala and Tamil
          samples. Internal page (noindex). All people and results are fictional demo data.
        </p>
        <nav aria-label="Themes" className="mt-4 flex flex-wrap gap-3 text-base">
          {THEME_IDS.map((id) => (
            <a key={id} href={`#theme-${id}`} className="underline">
              {PRESETS[id].name}
            </a>
          ))}
          <a href="#custom" className="underline">
            Custom colours
          </a>
          <a href="#overrides" className="underline">
            Copy overrides
          </a>
          <a href="#font-pairs" className="underline">
            Font pairs
          </a>
        </nav>
      </header>

      {THEME_IDS.map((id) => (
        <Fragment key={id}>
          <div id={`theme-${id}`} />
          <ThemeShowcase theme={resolveTheme({ preset: id })} title={`${PRESETS[id].name}: default colourway`} />
          <ColorwayStrip presetId={id} />
        </Fragment>
      ))}

      <div id="custom" />
      <ThemeShowcase
        theme={resolveTheme({ preset: "scholar", colorway: "custom", primary: "#8B1E3F", accent: "#2BB3A3" })}
        title="Custom colours: teacher picked burgundy + teal"
      />
      <ThemeShowcase
        theme={resolveTheme({ preset: "bright-minds", accent: "#FFE14D" })}
        title="Accent override that blends into the page (warning + outline)"
      />

      <div id="overrides" />
      <ThemeShowcase theme={resolveTheme({ preset: "exam-pro", colorway: "electric-blue" })} title="Copy overrides: “Register now”, “Book a seat”, “Pick your batch.”" overrides={overrideExample} />

      <div id="font-pairs" className="grid gap-4 p-5 sm:grid-cols-2 sm:px-12">
        {Object.values(FONT_PAIRS).map((pair) => (
          <div key={pair.id} {...themeRootProps(resolveTheme({ preset: "scholar", fontPair: pair.id }), "en", "tp-border rounded-card border-line p-5")}>
            <p className="tp-eyebrow m-0">{pair.name}</p>
            <p className="tp-heading m-0 mt-2 text-h3">Combined Mathematics</p>
            <p className="tp-heading m-0 text-h3" lang="si">සංයුක්ත ගණිතය</p>
            <p className="tp-heading m-0 text-h3" lang="ta">இணைந்த கணிதம்</p>
            <p className="m-0 mt-2 text-body">Weekly papers set to the A/L structure. <span lang="si">සතිපතා ප්‍රශ්න පත්‍ර.</span> <span lang="ta">வாராந்த வினாத்தாள்கள்.</span></p>
          </div>
        ))}
      </div>
    </main>
  );
}
