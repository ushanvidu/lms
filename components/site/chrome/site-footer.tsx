import type { SiteContext } from "@/lib/content/site-context";
import { PLANS } from "@/lib/plans";
import { MobileActionBar } from "@/components/site/ui/mobile-action-bar";
import { SECTION_ANCHOR } from "@/lib/content/site-context";
import { napAddressLine, siteNap } from "@/lib/seo/nap";

/** Thin footer on every page (+ the phone action bar). The full contact block is a section. */
export function SiteFooter({ ctx, platformUrl }: { ctx: SiteContext; platformUrl: string }) {
  const { t, data } = ctx;
  const year = new Date(data.publishedAt).getFullYear();
  const home = ctx.href("/");
  const enrolHref = ctx.sections.includes("CLASSES") ? `${home}#${SECTION_ANCHOR.CLASSES}` : `${home}#${SECTION_ANCHOR.CONTACT}`;
  // Name, address and phone exactly as in the LocalBusiness JSON-LD (lib/seo/nap.ts).
  const nap = siteNap(ctx);
  const address = napAddressLine(nap);
  return (
    <>
      <footer className="tp-inverse tp-border border-x-0 border-b-0 border-line">
        <div className="mx-auto flex w-full max-w-[1296px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-small text-muted sm:px-12">
          <address className="flex flex-wrap items-center gap-x-3 gap-y-1 not-italic">
            <span className="font-semibold text-ink">{nap.name}</span>
            {address ? <span>{address}</span> : null}
            {nap.phone && ctx.links.tel ? (
              <a href={ctx.links.tel} className="tp-num underline-offset-4 hover:underline">
                {nap.phone}
              </a>
            ) : nap.phone ? (
              <span className="tp-num">{nap.phone}</span>
            ) : null}
          </address>
          <p className="m-0">{t("footer.rights", { year, name: ctx.teacherName })}</p>
          <a href={ctx.href("/privacy")} className="underline-offset-4 hover:underline">
            {t("footer.privacy")}
          </a>
          {PLANS[data.site.plan].poweredByLink ? (
            <a href={platformUrl} className="underline-offset-4 hover:underline">
              {t("footer.poweredBy")}
            </a>
          ) : null}
        </div>
      </footer>
      <MobileActionBar
        whatsappHref={ctx.links.whatsapp ?? undefined}
        callHref={ctx.links.tel ?? undefined}
        enrolHref={enrolHref}
        labels={{ whatsapp: t("mobileBar.whatsapp"), call: t("mobileBar.call"), enrol: t("mobileBar.enrol"), nav: t("mobileBar.label") }}
      />
    </>
  );
}
