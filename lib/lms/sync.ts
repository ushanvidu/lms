import { forSite } from "@/lib/db/tenant";
import { lms } from "@/lib/lms";
import { classFromLms, liveUpdateFromLms } from "@/lib/lms/map";
import { LmsUnavailableError, type LmsClass } from "@/lib/lms/types";

export type ClassSyncResult = { created: number; updated: number };

/**
 * Bring a site's classes in line with the LMS: classes new to the site are created as DRAFTs
 * (linked by lmsClassId), linked ones get live seats/status (lib/lms/map.ts). Classes the teacher
 * made here, and their words, are never touched.
 */
export async function applyLmsClasses(siteId: string, classes: readonly LmsClass[]): Promise<ClassSyncResult> {
  const db = forSite(siteId);
  const existing = await db.class.findMany({ select: { id: true, slug: true, lmsClassId: true, status: true, seatsTotal: true, seatsLeft: true, sortOrder: true } });
  const byLms = new Map(existing.filter((c) => c.lmsClassId).map((c) => [c.lmsClassId!, c]));
  const taken = new Set(existing.map((c) => c.slug));
  let sortOrder = existing.reduce((m, c) => Math.max(m, c.sortOrder), -1);
  const result: ClassSyncResult = { created: 0, updated: 0 };

  for (const c of classes) {
    const current = byLms.get(c.id);
    if (current) {
      const data = liveUpdateFromLms(current, c);
      if (Object.keys(data).length > 0) {
        result.updated += (await db.class.updateMany({ where: { id: current.id }, data })).count;
      }
      continue;
    }
    const row = classFromLms(c, taken);
    taken.add(row.slug);
    await db.class.create({ data: { ...row, siteId, sortOrder: ++sortOrder } });
    result.created += 1;
  }
  return result;
}

/** The teacher's classes from the LMS; [] when the LMS can't list them yet. */
export async function fetchLmsClasses(teacherExternalId: string): Promise<LmsClass[] | null> {
  try {
    return await lms().listClasses(teacherExternalId);
  } catch (error) {
    if (error instanceof LmsUnavailableError) return null;
    throw error;
  }
}
