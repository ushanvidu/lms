import { ANY_SITE_ROLE, siteAccess } from "@/lib/auth/access";
import { forSite } from "@/lib/db/tenant";
import { env } from "@/lib/env";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { pickLocalized } from "@/lib/i18n/localized";
import { renderConsentForm } from "@/lib/legal/consent";
import { canonicalSiteOrigin } from "@/lib/tenancy/route";

/** Printable consent form for students and parents (lib/legal/consent.ts), ?lang=en|si|ta. */
export async function GET(request: Request, { params }: RouteContext<"/dashboard/sites/[siteId]/results/consent-form">) {
  const { siteId } = await params;
  const actor = /^[a-z0-9]{8,64}$/i.test(siteId) ? await siteAccess(siteId, ANY_SITE_ROLE) : null;
  if (!actor) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  const db = forSite(siteId);
  const site = await db.site.findUnique({
    where: { id: siteId },
    select: { slug: true, customDomain: true, domainStatus: true, settings: { select: { defaultLocale: true } }, profile: { select: { name: true } } },
  });
  if (!site) return new Response("Not found", { status: 404 });
  const requested = new URL(request.url).searchParams.get("lang");
  const defaultLocale = site.settings?.defaultLocale ?? "en";
  const locale: Locale = requested && isLocale(requested) ? requested : defaultLocale;
  const teacher = pickLocalized(site.profile?.name, locale, defaultLocale) || site.slug;
  const address = canonicalSiteOrigin(site, env().PLATFORM_DOMAIN).replace(/^https?:\/\//, "");
  const html = renderConsentForm({ locale, teacher, site: address, languageHref: (l) => `?lang=${l}` });
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
}
