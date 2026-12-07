import type { SiteContext } from "@/lib/content/site-context";
import { formatPhone } from "@/lib/content/links";
import { plain } from "@/lib/seo/text";

/**
 * Name, address and phone ("NAP") of the teacher's business, shown in the site footer and in the
 * LocalBusiness JSON-LD. Both read this one function, so the strings always match exactly, as
 * local search expects.
 *
 * Address: the main hall (the first venue a current class uses, else the first venue); for
 * online-only teachers, just the town. Phone: the phone number, else the WhatsApp number.
 */
export type Nap = {
  name: string;
  street: string | null;
  locality: string | null;
  region: string | null;
  /** Display form, e.g. "+94 77 123 4567"; JSON-LD uses the same string. */
  phone: string | null;
  email: string | null;
  mapUrl: string | null;
};

export function siteNap(ctx: Pick<SiteContext, "data" | "classes" | "pick" | "teacherName">): Nap {
  const { data, pick } = ctx;
  const s = data.settings;
  const used = new Set(ctx.classes.filter((c) => c.mode !== "ONLINE" && c.venueId).map((c) => c.venueId));
  const venue = data.venues.find((v) => used.has(v.id)) ?? data.venues[0] ?? null;
  const number = s.phone ?? s.whatsapp;
  return {
    name: ctx.teacherName,
    street: venue ? plain(pick(venue.address)) || null : null,
    locality: venue?.town || plain(pick(s.town)) || null,
    region: s.district || null,
    phone: number ? formatPhone(number) : null,
    email: s.email,
    mapUrl: venue?.mapUrl ?? null,
  };
}

/** "12 Temple Road, Nugegoda": the footer line, and streetAddress + addressLocality in JSON-LD. */
export function napAddressLine(nap: Nap): string {
  return [nap.street, nap.locality].filter(Boolean).join(", ");
}
