import { localizedSchema, type Localized } from "@/lib/validation/common";
import { LOCALES, type Locale } from "@/lib/i18n/locales";

/**
 * Pick the text for `locale`, falling back to the site's default locale, then to any language
 * that has a value. Returns "" for an empty/invalid value so callers can hide empty sections.
 */
export function pickLocalized(value: unknown, locale: Locale, fallback: Locale = "en"): string {
  const parsed = localizedSchema.safeParse(value);
  if (!parsed.success) return "";
  const v: Localized = parsed.data;
  return v[locale] ?? v[fallback] ?? LOCALES.map((l) => v[l]).find((s) => s !== undefined) ?? "";
}

/** Which locales have a value. Used for hreflang and the dashboard "missing translation" hints. */
export function localesPresent(value: unknown): Locale[] {
  const parsed = localizedSchema.safeParse(value);
  if (!parsed.success) return [];
  return LOCALES.filter((l) => parsed.data[l] !== undefined);
}
