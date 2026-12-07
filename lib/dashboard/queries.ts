import { cache } from "react";
import { notFound } from "next/navigation";
import type { Locale } from "@/lib/i18n/locales";
import type { MemberRole } from "@/lib/generated/prisma/enums";
import { ANY_SITE_ROLE, requireSiteAccess, type SiteActor } from "@/lib/auth/access";
import { forSite, type TenantDb } from "@/lib/db/tenant";
import { assetUrl } from "@/lib/storage/url";

/**
 * Reads for dashboard pages. Every page calls pageContext(siteId) first: it checks the session
 * and role (notFound otherwise, so site ids don't leak) and returns a forSite client.
 * Pages read headers through the session, so they render inside <Suspense> (Cache Components).
 */

export type PageContext = {
  siteId: string;
  actor: SiteActor;
  db: TenantDb;
  defaultLocale: Locale;
  enabledLocales: Locale[];
};

/** Deduplicated per request (layout, page and preview all ask for it). */
export const pageContext = cache(async function pageContext(siteId: string, roles: readonly MemberRole[] = ANY_SITE_ROLE): Promise<PageContext> {
  if (!/^[a-z0-9]{8,64}$/i.test(siteId)) notFound();
  const actor = await requireSiteAccess(siteId, roles);
  const db = forSite(siteId);
  const settings = await db.siteSettings.findFirst({ select: { defaultLocale: true, enabledLocales: true } });
  return { siteId, actor, db, defaultLocale: settings?.defaultLocale ?? "en", enabledLocales: settings?.enabledLocales ?? ["en"] };
});

/** Audit actions that change what Publish would freeze. Posts and lead/inbox actions are live. */
export const EDIT_ACTION_PREFIX = "edit.";

/** Everything the site header, Publish button and checklist need. */
export const siteSummary = cache(async function siteSummary(db: TenantDb, siteId: string) {
  const site = await db.site.findUnique({
    where: { id: siteId },
    select: {
      slug: true,
      status: true,
      plan: true,
      isDemo: true,
      customDomain: true,
      domainStatus: true,
      publishedSnapshot: { select: { version: true, createdAt: true } },
      settings: { select: { defaultLocale: true, enabledLocales: true, googleBusinessUrl: true, whatsapp: true } },
    },
  });
  if (!site) notFound();
  const since = site.publishedSnapshot?.createdAt;
  const [lastEdit, classes, results, shared, newLeads] = await Promise.all([
    db.auditLog.findFirst({ where: { action: { startsWith: EDIT_ACTION_PREFIX }, ...(since ? { createdAt: { gt: since } } : {}) }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    db.class.count(),
    db.result.count(),
    db.auditLog.count({ where: { action: "checklist.share" } }),
    db.lead.count({ where: { status: "NEW" } }),
  ]);
  return {
    ...site,
    /** Edits since the last publish (or any edit when never published). */
    hasUnpublishedChanges: Boolean(lastEdit) || !site.publishedSnapshot,
    lastEditAt: lastEdit?.createdAt ?? null,
    counts: { classes, results, newLeads },
    shared: shared > 0,
  };
});
export type SiteSummary = Awaited<ReturnType<typeof siteSummary>>;

export type AssetPreview = { id: string; url: string; width: number | null; height: number | null; mime: string; size: number };

/** URLs of a site's own assets, for image fields and file links in the editors. */
export async function assetPreviews(db: TenantDb, ids: readonly (string | null | undefined)[]): Promise<Record<string, AssetPreview>> {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (wanted.length === 0) return {};
  const rows = await db.asset.findMany({ where: { id: { in: wanted } }, select: { id: true, key: true, width: true, height: true, mime: true, size: true } });
  return Object.fromEntries(rows.map((a) => [a.id, { id: a.id, url: assetUrl(a.key), width: a.width, height: a.height, mime: a.mime, size: a.size }]));
}
