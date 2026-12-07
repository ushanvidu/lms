import type { ClassMode, ClassType, Medium } from "@/lib/generated/prisma/enums";
import type { ScheduleSlot } from "@/lib/validation/common";

/**
 * The LMS as this app sees it (D4). Two drivers: MockLmsAdapter (development, tests, and until the
 * LMS API is shared) and HttpLmsAdapter (LMS_DRIVER=http). Links return null when there is no LMS
 * to send visitors to, and the public site then hides the LMS login and uses WhatsApp to enrol.
 */
export interface LmsAdapter {
  readonly driver: "mock" | "http";
  /** Student login page of the LMS. */
  getLoginUrl(): string | null;
  /** Where a student enrols in one LMS class. */
  getEnrollUrl(lmsClassId: string): string | null;
  /** The teacher's classes in the LMS, for import and seat sync. */
  listClasses(teacherExternalId: string): Promise<LmsClass[]>;
}

/** One class as the LMS describes it (plain English text: the teacher translates it here). */
export type LmsClass = {
  id: string;
  subject: string;
  batch: string; // grade or batch, e.g. "2027 A/L"
  medium: Medium;
  mode: ClassMode;
  type: ClassType;
  schedule: ScheduleSlot[]; // Sri Lanka time
  startDate: string | null; // yyyy-mm-dd
  feeLkr: number | null;
  seatsTotal: number | null;
  seatsLeft: number | null;
  status: "OPEN" | "FULL" | "CLOSED";
};

export class LmsUnavailableError extends Error {}
