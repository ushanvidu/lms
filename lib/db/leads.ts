import { forSite } from "@/lib/db/tenant";
import type { EnquiryInput } from "@/lib/validation/lead";

/** Only published, active sites accept enquiries. */
export async function siteAcceptsEnquiries(siteId: string): Promise<boolean> {
  const site = await forSite(siteId).site.findUnique({ where: { id: siteId }, select: { status: true, publishedSnapshotId: true } });
  return site?.status === "ACTIVE" && site.publishedSnapshotId !== null;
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
