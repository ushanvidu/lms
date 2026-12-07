import { z } from "zod";
import { LOCALES, type Locale } from "@/lib/i18n/locales";

// ---------------------------------------------------------------- localised text

const text = z.string().trim().min(1).max(20_000);

/** { en?, si?, ta? } with at least one non-empty value. Stored in Json columns. */
export const localizedSchema = z
  .object({ en: text.optional(), si: text.optional(), ta: text.optional() })
  .strict()
  .refine((v) => LOCALES.some((l) => v[l] !== undefined), { message: "Enter the text in at least one language" });

export type Localized = z.infer<typeof localizedSchema>;

/** A Localized value that must include the given locales (e.g. the site's default locale). */
export function localizedRequiring(required: readonly Locale[]) {
  return localizedSchema.superRefine((v, ctx) => {
    for (const locale of required) {
      if (v[locale] === undefined) ctx.addIssue({ code: "custom", path: [locale], message: `Required in ${locale}` });
    }
  });
}

export const localizedListSchema = z.array(localizedSchema).max(50);

// ---------------------------------------------------------------- site slug

/** Hosts we use ourselves or that would confuse visitors; never available as a teacher slug. */
export const RESERVED_SLUGS = new Set([
  "app", "www", "api", "admin", "dashboard", "mail", "email", "smtp", "static", "assets", "cdn",
  "img", "images", "media", "files", "uploads", "docs", "help", "support", "status", "blog",
  "auth", "login", "signin", "signup", "register", "account", "billing", "pay", "payments",
  "lms", "dev", "staging", "preview", "test", "demo", "tecla", "tutorsites", "s",
]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "At least 3 characters")
  .max(40, "At most 40 characters")
  .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, "Use lowercase letters, numbers and single hyphens")
  .refine((s) => !s.includes("--"), "No double hyphens")
  .refine((s) => !RESERVED_SLUGS.has(s), "This address is reserved");

/** URL slug for posts, classes and resources (unique per site). */
export const contentSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens");

// ---------------------------------------------------------------- contact

/** Sri Lankan numbers normalised to E.164 (+94XXXXXXXXX). Accepts 07X..., 947X..., +947X... */
export const lkPhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .transform((v) => (v.startsWith("0") ? `+94${v.slice(1)}` : v.startsWith("94") ? `+${v}` : v))
  .pipe(z.string().regex(/^\+94\d{9}$/, "Enter a Sri Lankan number, e.g. 077 123 4567"));

export const SOCIAL_NETWORKS = ["facebook", "youtube", "tiktok", "instagram", "whatsapp_channel", "telegram", "linkedin", "x"] as const;

export const socialLinksSchema = z
  .array(z.object({ network: z.enum(SOCIAL_NETWORKS), url: z.url({ protocol: /^https$/ }) }).strict())
  .max(12);

// ---------------------------------------------------------------- classes

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time, e.g. 16:30");

/** Weekly slots in Asia/Colombo time. day: 0 = Sunday ... 6 = Saturday. */
export const scheduleSchema = z
  .array(
    z
      .object({ day: z.number().int().min(0).max(6), start: time, end: time })
      .strict()
      .refine((s) => s.start < s.end, { message: "End must be after start", path: ["end"] }),
  )
  .max(14);

export type ScheduleSlot = z.infer<typeof scheduleSchema>[number];

// ---------------------------------------------------------------- theme

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour, e.g. #1f3a5f");

/**
 * SiteSettings.tokenOverrides. colorway = a curated colourway id of the site's preset, or
 * "custom" (then primary is required). accent works with any colourway.
 */
export const tokenOverridesSchema = z
  .object({
    colorway: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
    primary: hexColorSchema.optional(),
    accent: hexColorSchema.optional(),
  })
  .strict()
  .refine((v) => v.colorway !== "custom" || v.primary !== undefined, {
    message: "Choose your main colour for a custom colour scheme",
    path: ["primary"],
  });

// ---------------------------------------------------------------- teacher profile

/** Results counters. The real number is rendered in HTML; animation only ever counts from it. */
export type TokenOverrides = z.infer<typeof tokenOverridesSchema>;

export const statsSchema = z
  .array(
    z
      .object({
        value: z.number().int().min(0).max(10_000_000),
        suffix: z.string().max(4).optional(), // "+", "%"
        label: localizedSchema,
      })
      .strict(),
  )
  .max(6);

/** "How I teach" points: a short title and one sentence. */
export const methodPointsSchema = z
  .array(z.object({ title: localizedSchema, body: localizedSchema }).strict())
  .max(6);
