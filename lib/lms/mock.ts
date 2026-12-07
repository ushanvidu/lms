import type { LmsAdapter, LmsClass } from "@/lib/lms/types";
import { lmsLinks } from "@/lib/lms/links-core";

/**
 * MockLmsAdapter: links from LMS_BASE_URL (null without it) and two FICTIONAL classes per teacher,
 * so provisioning and "Sync from LMS" can be tried end to end. Outside development and tests it
 * returns no classes: invented classes must never reach a real teacher's site.
 */
export function mockLmsAdapter(baseUrl: string | undefined, nodeEnv: string): LmsAdapter {
  const links = lmsLinks(baseUrl);
  return {
    driver: "mock",
    ...links,
    async listClasses(teacherExternalId) {
      if (nodeEnv === "production") return [];
      const id = (n: number) => `mock-${teacherExternalId}-${n}`.slice(0, 100);
      const classes: LmsClass[] = [
        {
          id: id(1),
          subject: "Combined Mathematics",
          batch: "2027 A/L (sample)",
          medium: "SI",
          mode: "PHYSICAL",
          type: "THEORY",
          schedule: [{ day: 6, start: "08:00", end: "12:00" }],
          startDate: null,
          feeLkr: 3000,
          seatsTotal: 80,
          seatsLeft: 24,
          status: "OPEN",
        },
        {
          id: id(2),
          subject: "Combined Mathematics",
          batch: "2026 A/L revision (sample)",
          medium: "SI",
          mode: "ONLINE",
          type: "REVISION",
          schedule: [{ day: 3, start: "19:00", end: "21:00" }],
          startDate: null,
          feeLkr: 2500,
          seatsTotal: null,
          seatsLeft: null,
          status: "OPEN",
        },
      ];
      return classes;
    },
  };
}
