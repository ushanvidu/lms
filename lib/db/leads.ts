import { forSite } from "@/lib/db/tenant";
import type { EnquiryInput, ResourceRequestInput } from "@/lib/validation/lead";
import type { SitePlan } from "@/lib/generated/prisma/enums";
import { canonicalCustomDomain } from "@/lib/tenancy/route";

/** A published, active site that takes public forms, or null. onCustomDomain decides Turnstile. */
export async function publicFormSite(siteId: string): Promise<{ onCustomDomain: boolean } | null> {
  const site = await forSite(siteId).site.findUnique({ where: { id: siteId }, select: { status: true, publishedSnapshotId: true, customDomain: true, domainStatus: true } });
  if (site?.status !== "ACTIVE" || site.publishedSnapshotId === null) return null;
  return { onCustomDomain: canonicalCustomDomain(site) !== null };
}

export async function createEnquiryLead(input: EnquiryInput) {
  const db = forSite(input.siteId);
  // A class id from the form only counts if it belongs to this site (forSite scopes the lookup).
  const classId = input.classId ? ((await db.class.findUnique({ where: { id: input.classId }, select: { id: true } }))?.id ?? null) : null;
  return db.lead.create({
    data: {
      siteId: input.siteId,
      kind: "ENQUIRY",
      name: input.name,
      phone: input.phone,
      message: input.message ?? null,
      classId,
      locale: input.locale,
    },
    select: { id: true },
  });
}

/**
 * A gated resource of an active, published site, with where its file lives. The plan is the live
 * one: gating stops working the moment a site leaves Pro (it falls back to "ask on WhatsApp").
 */
export async function findGatedResource(siteId: string, resourceId: string): Promise<{ plan: SitePlan; url: string | null; assetKey: string | null; onCustomDomain: boolean } | null> {
  const db = forSite(siteId);
  const [site, resource] = await Promise.all([
    db.site.findUnique({ where: { id: siteId }, select: { status: true, publishedSnapshotId: true, plan: true, customDomain: true, domainStatus: true } }),
    db.resource.findFirst({ where: { id: resourceId, gated: true }, select: { url: true, assetId: true } }),
  ]);
  if (!site || site.status !== "ACTIVE" || !site.publishedSnapshotId || !resource) return null;
  const asset = resource.assetId ? await db.asset.findFirst({ where: { id: resource.assetId }, select: { key: true } }) : null;
  return { plan: site.plan, url: resource.url, assetKey: asset?.key ?? null, onCustomDomain: canonicalCustomDomain(site) !== null };
}

export async function createDownloadLead(input: ResourceRequestInput) {
  const db = forSite(input.siteId);
  await db.lead.create({ data: { siteId: input.siteId, kind: "RESOURCE_DOWNLOAD", name: input.name, phone: input.phone, resourceId: input.resourceId, locale: input.locale }, select: { id: true } });
  await db.resource.updateMany({ where: { id: input.resourceId }, data: { downloadCount: { increment: 1 } } });
}
