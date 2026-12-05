import type { CSSProperties } from "react";
import { LOCALE_LABELS, type Locale } from "@/lib/i18n/locales";
import { fontPairClassName } from "@/lib/theme/fonts";
import { themeCssVars, themeDataAttributes, type ResolvedTheme } from "@/lib/theme/resolve";

/**
 * Props that turn any element into a themed site root: font variables, --tp-* variables,
 * data-theme/mode/decor hooks and the lang attribute (which switches Sinhala/Tamil metrics).
 * The public site spreads these on <body> (phase 3); /dev/themes spreads them on a <div> per theme.
 */
export function themeRootProps(theme: ResolvedTheme, locale: Locale, extraClassName = "") {
  return {
    lang: LOCALE_LABELS[locale].htmlLang,
    className: ["tp-root", fontPairClassName(theme.fontPair.id), extraClassName].filter(Boolean).join(" "),
    style: themeCssVars(theme) as CSSProperties,
    ...themeDataAttributes(theme),
  };
}
