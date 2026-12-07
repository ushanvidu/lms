import type { LmsClass } from "@/lib/lms/types";
import { uniqueSlug } from "@/lib/dashboard/slug";

/**
 * LMS class -> a new Class row (pure). Imported classes start as DRAFT: the teacher checks the
 * words (and adds Sinhala/Tamil) before they appear on the site. Text arrives in English and is
 * stored under `en`; the site falls back to it in other languages.
 */
export function classFromLms(c: LmsClass, takenSlugs: ReadonlySet<string>) {
  return {
    slug: uniqueSlug(`${c.subject} ${c.batch}`, takenSlugs, "class"),
    subject: { en: c.subject },
    gradeOrBatch: { en: c.batch },
    syllabus: "LOCAL" as const,
    medium: c.medium,
    type: c.type,
    mode: c.mode,
    schedule: c.schedule,
    startDate: c.startDate ? new Date(`${c.startDate}T00:00:00+05:30`) : null,
    feeLkr: c.feeLkr,
    seatsTotal: c.seatsTotal,
    seatsLeft: c.seatsLeft,
    lmsClassId: c.id,
    status: "DRAFT" as const,
  };
}

/**
 * Live fields the LMS owns on a class that is already linked, keeping only real changes: seats
 * always; status only once the teacher has put the class on the site (a DRAFT class stays a draft
 * whatever the LMS says).
 */
export function liveUpdateFromLms(
  current: { status: "DRAFT" | "OPEN" | "FULL" | "CLOSED"; seatsTotal: number | null; seatsLeft: number | null },
  next: { seatsTotal?: number | null; seatsLeft?: number | null; status?: "OPEN" | "FULL" | "CLOSED" },
) {
  return {
    ...(next.seatsTotal !== undefined && next.seatsTotal !== current.seatsTotal ? { seatsTotal: next.seatsTotal } : {}),
    ...(next.seatsLeft !== undefined && next.seatsLeft !== current.seatsLeft ? { seatsLeft: next.seatsLeft } : {}),
    ...(next.status !== undefined && current.status !== "DRAFT" && next.status !== current.status ? { status: next.status } : {}),
  };
}
