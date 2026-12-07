import type { SiteContext } from "@/lib/content/site-context";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { formatPhone } from "@/lib/content/links";
import { Section, SectionHeader } from "@/components/site/ui/section";
import { ButtonLink } from "@/components/site/ui/button";
import { EnquiryForm } from "@/components/site/islands/enquiry-form";
import { siteTurnstileKey } from "@/lib/security/turnstile";
import { IconMail, IconPhone, IconStar, IconWhatsApp } from "@/components/site/icons";

export const SOCIAL_LABELS: Record<string, string> = {
  facebook: "Facebook",
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  whatsapp_channel: "WhatsApp Channel",
  telegram: "Telegram",
  linkedin: "LinkedIn",
  x: "X",
};

/** WhatsApp, tel:, mailto:, socials, Google review link and the enquiry form. */
export function ContactSection({ ctx }: { ctx: SiteContext }) {
  const { t, pick, data, links } = ctx;
  const s = data.settings;
  return (
    <Section id={SECTION_ANCHOR.CONTACT} tone="inverse" labelledBy="contact-title">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <SectionHeader id="contact-title" eyebrow={t("contact.eyebrow")} title={t("contact.title")} lede={t("contact.lede")} />
          {links.whatsapp ? (
            <ButtonLink href={links.whatsapp} icon={<IconWhatsApp />} rel="noopener">
              {t("contact.whatsapp")}
            </ButtonLink>
          ) : null}
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {links.tel && s.phone ? (
              <li>
                <a href={links.tel} className="inline-flex min-h-11 items-center gap-3 no-underline">
                  <IconPhone />
                  <span>
                    <span className="block text-small text-muted">{t("cta.call")}</span>
                    <span className="tp-num block font-semibold">{formatPhone(s.phone)}</span>
                  </span>
                </a>
              </li>
            ) : null}
            {links.mailto && s.email ? (
              <li>
                <a href={links.mailto} className="inline-flex min-h-11 items-center gap-3 no-underline">
                  <IconMail />
                  <span>
                    <span className="block text-small text-muted">{t("cta.email")}</span>
                    <span className="block font-semibold">{s.email}</span>
                  </span>
                </a>
              </li>
            ) : null}
          </ul>
          {s.socialLinks.length || s.googleReviewUrl ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="sr-only">{t("contact.follow")}</span>
              {s.socialLinks.map((l) => (
                <a key={l.url} href={l.url} rel="noopener me" className="tp-border inline-flex min-h-11 items-center rounded-control border-line-strong px-4 text-small font-semibold no-underline hover:border-ink">
                  {SOCIAL_LABELS[l.network] ?? l.network}
                </a>
              ))}
              {s.googleReviewUrl ? (
                <a href={s.googleReviewUrl} rel="noopener" className="inline-flex min-h-11 items-center gap-2 px-2 text-small font-semibold underline-offset-4 hover:underline">
                  <IconStar />
                  {t("cta.leaveReview")}
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
        <EnquiryForm
          siteId={ctx.site.id}
          locale={ctx.locale}
          turnstileSiteKey={siteTurnstileKey(ctx.site)}
          classes={ctx.classes.map((c) => ({ id: c.id, label: `${pick(c.gradeOrBatch)} · ${t(`class.type.${c.type}`)} · ${t(`class.mode.${c.mode}`)}` }))}
          labels={{
            title: t("form.title"),
            lede: t("form.lede"),
            name: t("form.name"),
            phone: t("form.phone"),
            class: t("form.class"),
            classNotSure: t("form.classNotSure"),
            message: t("form.message"),
            optional: t("form.optional"),
            submit: t("form.submit"),
            sending: t("form.sending"),
            checking: t("form.checking"),
            privacy: t("form.privacy"),
            privacyLink: t("form.privacyLink"),
            privacyHref: ctx.href("/privacy"),
            success: t("form.success"),
            honeypot: t("form.honeypot"),
            errors: { name: t("form.error.name"), phone: t("form.error.phone"), message: t("form.error.message"), rate: t("form.error.rate"), verify: t("form.error.verify"), server: t("form.error.server") },
          }}
        />
      </div>
    </Section>
  );
}
