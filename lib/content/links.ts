/** Contact links. Pure, unit-tested. Numbers are stored E.164 (+94771234567). */

const digits = (phone: string) => phone.replace(/\D/g, "");

/** WhatsApp click-to-chat with a prefilled first message. */
export function whatsappHref(phone: string, text?: string): string {
  return `https://wa.me/${digits(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telHref(phone: string): string {
  return `tel:+${digits(phone)}`;
}

export function mailtoHref(email: string): string {
  return `mailto:${email}`;
}

/** "+94771234567" -> "+94 77 123 4567" (Sri Lankan grouping); other numbers are returned as is. */
export function formatPhone(phone: string): string {
  const d = digits(phone);
  return d.length === 11 && d.startsWith("94") ? `+94 ${d.slice(2, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : phone;
}

/** Path for `path` in `locale`: the site's default locale is unprefixed, others get /si or /ta. */
export function localePath(locale: string, defaultLocale: string, path = "/"): string {
  if (locale === defaultLocale) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}
