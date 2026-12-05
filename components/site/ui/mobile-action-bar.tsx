import { IconPhone, IconWhatsApp } from "@/components/site/icons";
import { cn } from "@/components/site/cn";

/**
 * Bottom action bar on phones: WhatsApp | Call | Enrol. Fixed on the public site (phase 3);
 * `fixed={false}` renders it inline for /dev/themes.
 */
export function MobileActionBar({
  whatsappHref,
  callHref,
  enrolHref,
  labels,
  fixed = true,
}: {
  whatsappHref?: string;
  callHref?: string;
  enrolHref: string;
  labels: { whatsapp: string; call: string; enrol: string; nav: string };
  fixed?: boolean;
}) {
  const item = "tp-transition flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[0.8125rem] font-semibold no-underline";
  return (
    <nav
      aria-label={labels.nav}
      className={cn(
        "tp-border flex border-x-0 border-b-0 border-line bg-surface pb-[env(safe-area-inset-bottom)]",
        fixed && "fixed inset-x-0 bottom-0 z-40 sm:hidden",
      )}
    >
      {whatsappHref ? (
        <a href={whatsappHref} className={cn(item, "text-ink hover:bg-tint")}>
          <IconWhatsApp />
          {labels.whatsapp}
        </a>
      ) : null}
      {callHref ? (
        <a href={callHref} className={cn(item, "text-ink hover:bg-tint")}>
          <IconPhone />
          {labels.call}
        </a>
      ) : null}
      <a href={enrolHref} className={cn(item, "bg-accent text-on-accent hover:bg-accent-hover")}>
        <span className="tp-heading text-body">{labels.enrol}</span>
      </a>
    </nav>
  );
}
