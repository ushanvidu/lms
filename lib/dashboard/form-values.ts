import { LOCALES, type Locale } from "@/lib/i18n/locales";

/**
 * Database values -> React Hook Form default values. Pure, used by server pages to prepare the
 * props of client editors. Forms hold every language as a string ("" = empty tab), so inputs
 * stay controlled; the zod schemas in lib/validation/dashboard.ts turn them back into Localized.
 */

export type LocalizedForm = Record<Locale, string>;

export const emptyLocalized = (): LocalizedForm => ({ en: "", si: "", ta: "" });

export function toLocalizedForm(value: unknown): LocalizedForm {
  const out = emptyLocalized();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const l of LOCALES) {
      const v = (value as Record<string, unknown>)[l];
      if (typeof v === "string") out[l] = v;
    }
  }
  return out;
}

export const toLocalizedList = (value: unknown): LocalizedForm[] => (Array.isArray(value) ? value.map(toLocalizedForm) : []);

/** The text to show for a Localized value in the dashboard: the default language, else any. */
export function pickText(value: unknown, preferred: Locale = "en"): string {
  const v = toLocalizedForm(value);
  return v[preferred] || v.en || v.si || v.ta || "";
}

export const str = (v: string | null | undefined): string => v ?? "";
export const num = (v: number | null | undefined): string => (v === null || v === undefined ? "" : String(v));
export const isoDate = (d: Date | null | undefined): string => (d ? d.toISOString().slice(0, 10) : "");
