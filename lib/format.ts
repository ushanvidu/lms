import type { ScheduleSlot } from "@/lib/validation/common";
import type { Translate } from "@/lib/i18n/copy";

/** Grouped digits ("9,000"). Sinhala and Tamil sites in Sri Lanka use Western digits too. */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-LK", { maximumFractionDigits: 4 }).format(value);
}

/** "16:30" -> { text: "4.30", period: "pm" }. Sri Lankan style uses a dot: 8.00, 6.30. */
function clock(time: string): { text: string; period: "am" | "pm" } {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "pm" : "am";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { text: `${hour12}.${String(m).padStart(2, "0")}`, period };
}

/** "8.00 am – 12.00 pm", or "6.30 – 9.30 pm" when both ends share am/pm (as on the design). */
export function formatTimeRange(start: string, end: string, t: Translate): string {
  const a = clock(start);
  const b = clock(end);
  const label = (c: ReturnType<typeof clock>) => t(c.period === "am" ? "time.am" : "time.pm", { time: c.text });
  return a.period === b.period ? `${t(a.period === "am" ? "time.am" : "time.pm", { time: `${a.text} – ${b.text}` })}` : `${label(a)} – ${label(b)}`;
}

/** "Saturdays · 8.00 am – 12.00 pm" */
export function formatSlot(slot: ScheduleSlot, t: Translate): string {
  return `${t(`day.${slot.day}` as `day.${0 | 1 | 2 | 3 | 4 | 5 | 6}`)} · ${formatTimeRange(slot.start, slot.end, t)}`;
}

/** "LKR 3,500" / "රු. 3,500" */
export function formatFee(amount: number, t: Translate): string {
  return t("class.fee", { amount: formatNumber(amount) });
}

/** Seats badge text, or null when the teacher doesn't publish seat numbers. */
export function seatsLabel(seatsLeft: number | null | undefined, t: Translate, fewAt = 10): string | null {
  if (seatsLeft == null) return null;
  if (seatsLeft <= 0) return t("class.full");
  return seatsLeft <= fewAt ? t("class.fewSeatsLeft", { count: seatsLeft }) : t("class.seatsLeft", { count: seatsLeft });
}
