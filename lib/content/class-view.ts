import type { ClassCardProps } from "@/components/site/ui/class-card";
import type { Translate } from "@/lib/i18n/copy";
import { pickLocalized } from "@/lib/i18n/localized";
import type { Locale } from "@/lib/i18n/locales";
import { formatFee, formatSlot, seatsLabel } from "@/lib/format";
import type { ClassMode, ClassStatus, ClassType, Medium, Syllabus } from "@/lib/generated/prisma/enums";
import type { ScheduleSlot } from "@/lib/validation/common";

/** The fields a class card needs, as stored (Localized JSON): from a snapshot or seed data. */
export type ClassForView = {
  subject: unknown;
  gradeOrBatch: unknown;
  description?: unknown;
  syllabus: Syllabus;
  medium: Medium;
  type: ClassType;
  mode: ClassMode;
  schedule: ScheduleSlot[];
  feeLkr?: number | null;
  seatsLeft?: number | null;
  status?: ClassStatus;
  /** LMS enrol link, or a fallback (WhatsApp). */
  enrolHref: string | null;
  enrolExternal?: boolean;
  detailsHref?: string;
  venueName?: unknown;
};

export const FEW_SEATS = 10;

/** Localise and format a class for <ClassCard>. Shared by the public site and /dev/themes. */
export function toClassCardProps(c: ClassForView, locale: Locale, fallback: Locale, t: Translate): ClassCardProps {
  const pick = (v: unknown) => pickLocalized(v, locale, fallback);
  const full = c.status === "FULL" || (c.seatsLeft != null && c.seatsLeft <= 0);
  return {
    batch: pick(c.gradeOrBatch),
    typeLabel: t(`class.type.${c.type}`),
    modeLabel: t(`class.mode.${c.mode}`),
    subject: pick(c.subject),
    meta: `${t(`class.syllabus.${c.syllabus}`)} · ${t(`class.medium.${c.medium}`)}`,
    place: pick(c.venueName) || pick(c.description) || t(`class.mode.${c.mode}`),
    schedule: c.schedule.map((slot) => formatSlot(slot, t)),
    fee: c.feeLkr != null ? formatFee(c.feeLkr, t) : undefined,
    perMonth: c.feeLkr != null ? t("class.perMonth") : undefined,
    seats: full ? t("class.full") : seatsLabel(c.seatsLeft, t, FEW_SEATS),
    seatsUrgent: !full && c.seatsLeft != null && c.seatsLeft <= FEW_SEATS,
    enrolLabel: full ? t("class.full") : t("cta.enrolClass"),
    enrolHref: full ? null : c.enrolHref,
    enrolExternal: c.enrolExternal,
    detailsHref: c.detailsHref,
  };
}
