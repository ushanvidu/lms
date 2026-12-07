import { z } from "zod";
import { lkPhoneSchema, slugSchema } from "@/lib/validation/common";

/** Payloads the LMS sends (/api/provision, /api/lms/webhook). Unknown keys are ignored. */

export const externalIdSchema = z.string().trim().min(1).max(100).regex(/^[\w.:@-]+$/, "Letters, numbers and . _ : @ - only");
const planSchema = z.enum(["BASIC", "PRO"]);

export const provisionSchema = z.object({
  externalId: externalIdSchema,
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().max(254).email(),
  /** Sri Lankan mobile; becomes the site's WhatsApp number. */
  phone: lkPhoneSchema.optional(),
  plan: planSchema,
  /** The site's main language. */
  locale: z.enum(["en", "si", "ta"]).default("en"),
  /** Wanted address; made unique (and replaced when reserved or invalid). */
  slug: z.string().trim().toLowerCase().max(40).optional(),
});
export type ProvisionInput = z.infer<typeof provisionSchema>;

const seats = z.number().int().min(0).max(100_000).nullable();

export const webhookEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("class.updated"),
    teacherExternalId: externalIdSchema,
    lmsClassId: externalIdSchema,
    seatsTotal: seats.optional(),
    seatsLeft: seats.optional(),
    status: z.enum(["OPEN", "FULL", "CLOSED"]).optional(),
  }),
  z.object({ type: z.literal("class.removed"), teacherExternalId: externalIdSchema, lmsClassId: externalIdSchema }),
  z.object({ type: z.literal("plan.changed"), teacherExternalId: externalIdSchema, plan: planSchema }),
]);
export type WebhookEvent = z.infer<typeof webhookEventSchema>;

export const webhookSchema = z.object({ events: z.array(webhookEventSchema).min(1).max(100) });

/** A wanted slug if it is a valid, unreserved address; else null (the name is used instead). */
export function wantedSlug(slug: string | undefined): string | null {
  return slug && slugSchema.safeParse(slug).success ? slug : null;
}
