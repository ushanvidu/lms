export const LOCALES = ["en", "si", "ta"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_LABELS: Record<Locale, { native: string; english: string; htmlLang: string }> = {
  en: { native: "English", english: "English", htmlLang: "en" },
  si: { native: "සිංහල", english: "Sinhala", htmlLang: "si" },
  ta: { native: "தமிழ்", english: "Tamil", htmlLang: "ta" },
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}
