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

const INTL_LOCALE: Record<string, string> = { en: "en-GB", si: "si-LK", ta: "ta-LK" };

/** "1 Dec 2026" / "2026 දෙසැ 1" / "1 டிச. 2026", in Sri Lanka time. */
export function formatDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale] ?? "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Colombo" }).format(new Date(iso));
}

/** Ranks: "1st", "2nd", "23rd" in English; Sinhala and Tamil show the plain number. */
export function formatRank(rank: number, locale: string): { number: string; suffix: string } {
  if (locale !== "en") return { number: String(rank), suffix: "" };
  const rule = new Intl.PluralRules("en-GB", { type: "ordinal" }).select(rank);
  const suffix = { one: "st", two: "nd", few: "rd", other: "th", zero: "th", many: "th" }[rule];
  return { number: String(rank), suffix };
}

/** "3.2 MB", "860 KB" */
export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}
