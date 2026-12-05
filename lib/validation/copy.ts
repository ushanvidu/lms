import { z } from "zod";
import { COPY, COPY_KEYS, placeholdersOf, type CopyKey } from "@/lib/i18n/copy";
import { LOCALES } from "@/lib/i18n/locales";

const overrideText = z.string().trim().min(1, "Leave it empty to use the default").max(200, "Keep it under 200 characters");

/**
 * SiteSettings.copyOverrides: { [copyKey]: { en?, si?, ta? } }. Any key from lib/i18n/copy.ts,
 * any text in any script. Placeholders must be ones the default text uses, so "{count} seats left"
 * can become "Hurry, {count} places left" or "Few places left", but not "{foo} left".
 */
export const copyOverridesSchema = z
  .partialRecord(
    z.enum(COPY_KEYS as [CopyKey, ...CopyKey[]]),
    z.object({ en: overrideText.optional(), si: overrideText.optional(), ta: overrideText.optional() }).strict(),
  )
  .superRefine((overrides, ctx) => {
    for (const [key, byLocale] of Object.entries(overrides) as [CopyKey, Record<string, string | undefined>][]) {
      for (const locale of LOCALES) {
        const text = byLocale[locale];
        if (text === undefined) continue;
        const allowed = new Set(placeholdersOf(COPY[key][locale]));
        const unknown = placeholdersOf(text).filter((p) => !allowed.has(p));
        if (unknown.length) {
          ctx.addIssue({
            code: "custom",
            path: [key, locale],
            message: `Unknown placeholder ${unknown.map((p) => `{${p}}`).join(", ")}. You can use: ${[...allowed].map((p) => `{${p}}`).join(", ") || "none"}`,
          });
        }
      }
    }
  });

export type CopyOverridesInput = z.infer<typeof copyOverridesSchema>;
