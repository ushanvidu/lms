import { COPY } from "@/lib/i18n/copy";
import type { Locale } from "@/lib/i18n/locales";
import type { ClassLevel } from "@/lib/content/levels";
import type { Localized } from "@/lib/validation/common";

/**
 * A first hero headline for a new site, built from the onboarding answers, so the site looks
 * finished before the teacher writes anything. The subject is marked *like this* (D22, the
 * highlighted words). A language gets a headline only if every part exists in it; the site falls
 * back to the default language otherwise. Teachers rewrite it in the hero editor.
 */
const MAX = 160;

function list(items: string[], locale: Locale): string {
  if (locale !== "en" || items.length < 2) return items.join(", ");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export function draftHeadline(subjects: readonly Localized[], levels: readonly ClassLevel[], town: Localized, locales: readonly Locale[]): Localized {
  const out: Localized = {};
  for (const locale of locales) {
    const names = subjects.map((s) => s[locale]?.trim()).filter((s): s is string => Boolean(s));
    const place = town[locale]?.trim();
    if (names.length !== subjects.length || names.length === 0 || !place) continue;
    const subject = `*${list(names, locale)}*`;
    const lv = list(levels.map((l) => COPY[`level.${l}`][locale]), locale);
    const text =
      locale === "en" ? `${subject} classes${lv ? ` for ${lv}` : ""} in ${place}`
      : locale === "si" ? `${subject} පන්ති${lv ? ` · ${lv}` : ""} · ${place}`
      : `${subject} வகுப்புகள்${lv ? ` · ${lv}` : ""} · ${place}`;
    out[locale] = text.length <= MAX ? text : `${subject} · ${place}`.slice(0, MAX);
  }
  return out;
}
