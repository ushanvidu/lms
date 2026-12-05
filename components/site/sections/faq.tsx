import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { ButtonLink } from "@/components/site/ui/button";
import { FaqItem } from "@/components/site/ui/faq-item";
import { IconWhatsApp } from "@/components/site/icons";

export function FaqSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick } = ctx;
  return (
    <Section id={SECTION_ANCHOR.FAQ} tone="alt" labelledBy="faq-title">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <SectionHeader id="faq-title" eyebrow={t("faq.eyebrow")} title={t("faq.title")} lede={t("faq.lede")} />
          {ctx.links.whatsapp ? (
            <ButtonLink href={ctx.links.whatsapp} variant="outline" icon={<IconWhatsApp />} rel="noopener">
              {t("faq.ask")}
            </ButtonLink>
          ) : null}
        </div>
        <div>
          {ctx.data.faqs.map((f, i) => (
            <FaqItem key={f.id} question={pick(f.question)} answer={pick(f.answer)} open={i === 0} />
          ))}
        </div>
      </div>
    </Section>
  );
}
