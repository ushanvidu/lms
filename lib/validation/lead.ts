import { z } from "zod";
import { LOCALES } from "@/lib/i18n/locales";
import { lkPhoneSchema } from "@/lib/validation/common";
import type { EnquiryField } from "@/lib/validation/lead-form";

/** Public enquiry form (contact section). Error codes map to localised copy in the form. */
export const enquirySchema = z.object({
  siteId: z.string().min(1).max(40),
  locale: z.enum(LOCALES),
  name: z.string().trim().min(1, "name").max(80, "name"),
  phone: lkPhoneSchema,
  classId: z
    .string()
    .max(40)
    .optional()
    .transform((v) => v || undefined),
  message: z
    .string()
    .trim()
    .max(1000, "message")
    .optional()
    .transform((v) => v || undefined),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;
export { HONEYPOT_FIELD, type EnquiryField, type EnquiryState } from "@/lib/validation/lead-form";

/** The honeypot input's name. Real people never see it; bots fill it in. */

export function parseEnquiry(form: FormData): { ok: true; data: EnquiryInput } | { ok: false; fields: EnquiryField[] } {
  const raw = Object.fromEntries(["siteId", "locale", "name", "phone", "classId", "message"].map((k) => [k, form.get(k) ?? undefined]));
  const parsed = enquirySchema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };
  const fields = new Set<EnquiryField>();
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (key === "name" || key === "phone" || key === "message") fields.add(key);
  }
  return { ok: false, fields: [...fields] };
}
