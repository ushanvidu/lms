import type { ScheduleSlot } from "@/lib/validation/common";

/** Weekly timetable layout (pure, unit-tested). Sri Lankan weeks start on Monday. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
export type Band = "morning" | "afternoon" | "evening";
export const BANDS: Band[] = ["morning", "afternoon", "evening"];

export function bandOf(start: string): Band {
  const hour = Number(start.split(":")[0]);
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

export type TimetableEntry<T> = { item: T; slot: ScheduleSlot };
export type TimetableRow<T> = { band: Band; start: string; end: string; cells: TimetableEntry<T>[][] };

/** Rows = time bands that have classes; cells = one list per day in WEEK_ORDER, sorted by start. */
export function buildTimetable<T>(items: { item: T; schedule: ScheduleSlot[] }[]): TimetableRow<T>[] {
  const entries = items.flatMap(({ item, schedule }) => schedule.map((slot) => ({ item, slot })));
  return BANDS.flatMap((band) => {
    const inBand = entries.filter((e) => bandOf(e.slot.start) === band);
    if (!inBand.length) return [];
    const start = inBand.map((e) => e.slot.start).sort()[0];
    const end = inBand.map((e) => e.slot.end).sort().at(-1) ?? start;
    const cells = WEEK_ORDER.map((day) => inBand.filter((e) => e.slot.day === day).sort((a, b) => a.slot.start.localeCompare(b.slot.start)));
    return [{ band, start, end, cells }];
  });
}
