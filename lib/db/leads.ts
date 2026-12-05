import { prisma } from "@/lib/db/client";
import type { EnquiryInput } from "@/lib/validation/lead";

/** Only published, active sites accept enquiries. */
export async function siteAcceptsEnquiries(siteId: string): Promise<boolean> {
  const site = await prisma.site.findUnique({ where: { id: siteId }, select: { status: true, publishedSnapshotId: true } });
  return site?.status === "ACTIVE" && site.publishedSnapshotId !== null;
}

export async function createEnquiryLead(input: EnquiryInput) {
  // A class id from the form only counts if it belongs to this site.
  const classId = input.classId
    ? ((await prisma.class.findFirst({ where: { id: input.classId, siteId: input.siteId }, select: { id: true } }))?.id ?? null)
    : null;
  return prisma.lead.create({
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
