import { z } from "zod";
import { CLASS_LEVELS } from "@/lib/content/levels";
import { LOCALES, type Locale } from "@/lib/i18n/locales";
import { contentSlugSchema, hexColorSchema, lkPhoneSchema, scheduleSchema, slugSchema, socialLinksSchema, type Localized } from "@/lib/validation/common";
import { tiptapDocSchema } from "@/lib/validation/rich-text";

/**
 * Dashboard forms (phase 6). One zod schema per form, used twice: by React Hook Form in the
 * browser (zodResolver) and by the Server Action, which never trusts the browser.
 *
 * Localised fields arrive as { en?: string, si?: string, ta?: string } with "" for an empty tab
 * and leave as a Localized value (empties dropped) or null. A field marked required must be
 * filled in the site's default language (D11); other languages fall back to it on the site.
 */

// ---------------------------------------------------------------- building blocks

const tab = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`).optional();

function clean(v: Partial<Record<Locale, string | undefined>>): Localized | null {
  const out: Localized = {};
  for (const l of LOCALES) if (v[l]?.trim()) out[l] = v[l]!.trim();
  return Object.keys(out).length ? out : null;
}

/** An optional localised text. */
export function optionalText(max = 2000) {
  return z.object({ en: tab(max), si: tab(max), ta: tab(max) }).transform(clean);
}

/** A localised text that must be filled in `required` (the site's default language). */
export function requiredText(required: Locale, max = 2000) {
  return z
    .object({ en: tab(max), si: tab(max), ta: tab(max) })
    .superRefine((v, ctx) => {
      if (!v[required]?.trim()) ctx.addIssue({ code: "custom", path: [required], message: "Required" });
    })
    .transform((v) => clean(v)!);
}

const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

const optionalHttps = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Use a full https:// link")
  .transform((v) => (v === "" ? null : v));

const optionalPhone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const r = lkPhoneSchema.safeParse(v);
    if (!r.success) ctx.addIssue({ code: "custom", message: r.error.issues[0]?.message ?? "Enter a Sri Lankan number" });
    return r.success ? r.data : null;
  });

/** "yyyy-mm-dd" from <input type="date"> or "". */
const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Pick a date")
  .transform((v) => (v === "" ? null : v));

const optionalInt = (min: number, max: number) =>
  z.union([z.number(), z.string()]).transform((v, ctx) => {
    if (v === "" || v === null) return null;
    const n = typeof v === "number" ? v : Number(v);
    if (!Number.isInteger(n) || n < min || n > max) {
      ctx.addIssue({ code: "custom", message: `Enter a whole number from ${min} to ${max}` });
      return null;
    }
    return n;
  });

const id = z.string().min(1).max(64);
const optionalId = z
  .string()
  .max(64)
  .nullable()
  .transform((v) => v || null);

/** A YouTube link or id -> the 11-character video id. */
export function youtubeId(input: string): string | null {
  const v = input.trim();
  if (/^[\w-]{11}$/.test(v)) return v;
  try {
    const url = new URL(v);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return /^\/([\w-]{11})/.exec(url.pathname)?.[1] ?? null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      return url.searchParams.get("v")?.match(/^[\w-]{11}$/)?.[0] ?? /^\/(?:embed|shorts|live)\/([\w-]{11})/.exec(url.pathname)?.[1] ?? null;
    }
  } catch {
    // not a URL
  }
  return null;
}

const optionalYoutube = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const yt = youtubeId(v);
    if (!yt) ctx.addIssue({ code: "custom", message: "Paste a YouTube link, e.g. https://youtu.be/…" });
    return yt;
  });

// ---------------------------------------------------------------- site settings

export const SECTION_KEYS = ["HERO", "RESULTS_COUNTERS", "ABOUT", "CLASSES", "RESULTS", "TESTIMONIALS", "RESOURCES", "POSTS", "VIDEOS", "GALLERY", "LOCATIONS", "FAQ", "CONTACT"] as const;
export const DISTRICTS = [
  "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo", "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara", "Kandy", "Kegalle", "Kilinochchi",
  "Kurunegala", "Mannar", "Matale", "Matara", "Monaragala", "Mullaitivu", "Nuwara Eliya", "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya",
] as const;

const levelsSchema = z.array(z.enum(CLASS_LEVELS)).max(9);
const localeSchema = z.enum(LOCALES);

/** Languages: the default is served at "/", the others at /si, /ta. */
export const languagesSchema = z
  .object({ defaultLocale: localeSchema, enabledLocales: z.array(localeSchema).min(1).max(3) })
  .refine((v) => v.enabledLocales.includes(v.defaultLocale), { message: "The main language must be one of the site's languages", path: ["enabledLocales"] })
  .transform((v) => ({ ...v, enabledLocales: LOCALES.filter((l) => v.enabledLocales.includes(l)) }));

export const detailsSchema = (req: Locale) =>
  z.object({
    town: requiredText(req, 60),
    district: z.union([z.enum(DISTRICTS), z.literal("")]).transform((v) => v || null),
    subjects: z.array(requiredText(req, 60)).min(1, "Add at least one subject").max(10),
    levels: levelsSchema,
  });

export const contactSchema = z.object({
  whatsapp: optionalPhone,
  phone: optionalPhone,
  email: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email")
    .transform((v) => (v === "" ? null : v.toLowerCase())),
  socialLinks: socialLinksSchema,
  googleBusinessUrl: optionalHttps,
  googleReviewUrl: optionalHttps,
});

export const sectionsSchema = z
  .object({ order: z.array(z.enum(SECTION_KEYS)).length(SECTION_KEYS.length), enabled: z.array(z.enum(SECTION_KEYS)) })
  .refine((v) => new Set(v.order).size === SECTION_KEYS.length, "Every section must appear once")
  .transform((v) => ({ order: ["HERO", ...v.order.filter((k) => k !== "HERO")] as (typeof SECTION_KEYS)[number][], enabled: [...new Set(["HERO", ...v.enabled])] as (typeof SECTION_KEYS)[number][] }));

export const THEME_PRESET_ENUMS = ["SCHOLAR", "CHALKBOARD", "BRIGHT_MINDS", "EXAM_PRO"] as const;

export const themeSchema = z
  .object({
    preset: z.enum(THEME_PRESET_ENUMS),
    colorway: z.string().regex(/^[a-z0-9-]{1,40}$/),
    primary: z.union([hexColorSchema, z.literal("")]),
    accent: z.union([hexColorSchema, z.literal("")]),
    fontPair: z.string().regex(/^[a-z0-9-]{1,40}$/),
  })
  .refine((v) => v.colorway !== "custom" || v.primary !== "", { message: "Choose your main colour", path: ["primary"] });

export const seoSchema = z.object({ seoTitle: optionalText(70), seoDescription: optionalText(160) });

// ---------------------------------------------------------------- teacher profile

export const heroSchema = (req: Locale) =>
  z.object({
    name: requiredText(req, 80),
    headline: requiredText(req, 160),
    heroBadge: optionalText(80),
    portraitAssetId: optionalId,
  });

export const aboutSchema = (req: Locale) =>
  z.object({
    bio: optionalText(2000),
    qualifications: z.array(requiredText(req, 160)).max(10),
    methodPoints: z.array(z.object({ title: requiredText(req, 80), body: optionalText(300) })).max(6),
    introVideo: optionalYoutube,
  });

export const statsSchema = (req: Locale) =>
  z.object({
    stats: z
      .array(
        z.object({
          value: optionalInt(0, 10_000_000).refine((v) => v !== null, "Enter a number"),
          suffix: z.enum(["", "+", "%"]),
          label: requiredText(req, 40),
        }),
      )
      .max(6),
  });

// ---------------------------------------------------------------- collections

export const CLASS_STATUSES = ["DRAFT", "OPEN", "FULL", "CLOSED"] as const;

export const classSchema = (req: Locale) =>
  z
    .object({
      slug: z.union([contentSlugSchema, z.literal("")]),
      subject: requiredText(req, 80),
      gradeOrBatch: requiredText(req, 80),
      description: optionalText(600),
      syllabus: z.enum(["LOCAL", "CAMBRIDGE", "EDEXCEL", "OTHER"]),
      medium: z.enum(["SI", "EN", "TA"]),
      type: z.enum(["THEORY", "REVISION", "PAPER", "INDIVIDUAL"]),
      mode: z.enum(["PHYSICAL", "ONLINE", "HYBRID"]),
      venueId: optionalId,
      schedule: scheduleSchema,
      startDate: optionalDate,
      feeLkr: optionalInt(0, 1_000_000),
      seatsTotal: optionalInt(0, 5000),
      enrollUrl: optionalHttps,
      status: z.enum(CLASS_STATUSES),
    })
    .refine((v) => v.mode === "ONLINE" || v.venueId !== null, { message: "Choose where the class meets", path: ["venueId"] });

export const venueSchema = (req: Locale) =>
  z.object({
    name: requiredText(req, 80),
    address: optionalText(200),
    town: z.string().trim().min(1, "Required").max(60),
    mapUrl: optionalHttps,
  });

export const resultSchema = (req: Locale) =>
  z
    .object({
      year: optionalInt(1990, 2100).refine((v) => v !== null, "Enter the exam year"),
      exam: requiredText(req, 80),
      studentName: z.string().trim().min(1, "Required").max(80),
      school: optionalString(120),
      rankType: z.union([z.enum(["ISLAND", "DISTRICT"]), z.literal("")]).transform((v) => v || null),
      rank: optionalInt(1, 100_000),
      grade: optionalString(20),
      zScore: z
        .string()
        .trim()
        .refine((v) => v === "" || /^-?\d(\.\d{1,4})?$/.test(v), "e.g. 2.8456")
        .transform((v) => (v === "" ? null : v)),
      photoAssetId: optionalId,
      consentGiven: z.boolean(),
    })
    .refine((v) => !v.photoAssetId || v.consentGiven, { message: "A student photo needs the parent's consent", path: ["consentGiven"] });

export const testimonialSchema = (req: Locale) =>
  z.object({
    name: z.string().trim().min(1, "Required").max(80),
    batch: optionalString(40),
    result: optionalString(60),
    quote: requiredText(req, 600),
    consentGiven: z.boolean(),
  });

export const resourceSchema = (req: Locale) =>
  z
    .object({
      slug: z.union([contentSlugSchema, z.literal("")]),
      title: requiredText(req, 120),
      description: optionalText(400),
      type: z.enum(["PDF", "IMAGE", "DOC", "LINK", "OTHER"]),
      url: optionalHttps,
      assetId: optionalId,
      gated: z.boolean(),
    })
    .refine((v) => v.url !== null || v.assetId !== null, { message: "Upload a file or paste a link", path: ["url"] });

export const videoSchema = (req: Locale) =>
  z.object({
    youtube: optionalYoutube.refine((v) => v !== null, "Paste a YouTube link"),
    title: requiredText(req, 120),
    description: optionalText(400),
    uploadDate: optionalDate,
  });

export const galleryImageSchema = z.object({ assetId: id, caption: optionalText(160) });

export const faqSchema = (req: Locale) => z.object({ question: requiredText(req, 200), answer: requiredText(req, 1500) });

export const POST_KINDS = ["NEWS", "ARTICLE", "ANNOUNCEMENT"] as const;

export const postSchema = (req: Locale) =>
  z
    .object({
      slug: z.union([contentSlugSchema, z.literal("")]),
      kind: z.enum(POST_KINDS),
      title: requiredText(req, 140),
      excerpt: optionalText(300),
      body: z.object({ en: tiptapDocSchema.nullable(), si: tiptapDocSchema.nullable(), ta: tiptapDocSchema.nullable() }).partial(),
      coverAssetId: optionalId,
      /** DRAFT: not shown. PUBLISHED: live now. SCHEDULED: goes live at publishAt. */
      status: z.enum(["DRAFT", "PUBLISHED", "SCHEDULED"]),
      /** "yyyy-mm-ddThh:mm" in Sri Lanka time (from <input type="datetime-local">). */
      publishAt: z.string().trim(),
    })
    .superRefine((v, ctx) => {
      if (v.status === "SCHEDULED" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v.publishAt)) {
        ctx.addIssue({ code: "custom", path: ["publishAt"], message: "Pick when the post should go live" });
      }
    });

/** Sri Lanka has no daylight saving: local time is always UTC+05:30. */
export function colomboLocalToDate(local: string): Date | null {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) ? new Date(`${local}:00+05:30`) : null;
}

export function dateToColomboLocal(date: Date): string {
  return new Date(date.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 16);
}

// ---------------------------------------------------------------- onboarding

export const onboardingSchema = z
  .object({
    slug: slugSchema,
    defaultLocale: localeSchema,
    enabledLocales: z.array(localeSchema).min(1).max(3),
    name: z.object({ en: tab(80), si: tab(80), ta: tab(80) }),
    subjects: z.array(z.object({ en: tab(60), si: tab(60), ta: tab(60) })).min(1, "Choose at least one subject").max(10),
    levels: levelsSchema.min(1, "Choose at least one level"),
    town: z.object({ en: tab(60), si: tab(60), ta: tab(60) }),
    district: z.union([z.enum(DISTRICTS), z.literal("")]),
    preset: z.enum(THEME_PRESET_ENUMS),
    colorway: z.string().regex(/^[a-z0-9-]{1,40}$/),
    whatsapp: lkPhoneSchema,
  })
  .superRefine((v, ctx) => {
    if (!v.enabledLocales.includes(v.defaultLocale)) ctx.addIssue({ code: "custom", path: ["enabledLocales"], message: "Include the main language" });
    const req = v.defaultLocale;
    if (!v.name[req]?.trim()) ctx.addIssue({ code: "custom", path: ["name", req], message: "Required" });
    if (!v.town[req]?.trim()) ctx.addIssue({ code: "custom", path: ["town", req], message: "Required" });
    v.subjects.forEach((s, i) => {
      if (!s[req]?.trim()) ctx.addIssue({ code: "custom", path: ["subjects", i, req], message: "Required" });
    });
  });

export type OnboardingInput = z.input<typeof onboardingSchema>;
export { clean as cleanLocalized };
