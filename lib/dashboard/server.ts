import { refresh, updateTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import type { MemberRole } from "@/lib/generated/prisma/enums";
import type { Locale } from "@/lib/i18n/locales";
import { ANY_SITE_ROLE, requireSiteAccess, type SiteActor } from "@/lib/auth/access";
import { postsTag, seatsTag } from "@/lib/content/queries";
import { writeAudit } from "@/lib/db/site-content";
import { forSite, type Prisma, type TenantDb } from "@/lib/db/tenant";
import { errorResult, fieldErrorsOf, type ActionResult } from "@/lib/dashboard/action-result";
import { sanitizeInput } from "@/lib/validation/sanitize";
import { consumeRateLimit } from "@/lib/db/rate-limit";
import { reportError } from "@/lib/monitoring/report";
export { slugify, uniqueSlug } from "@/lib/dashboard/slug";


/**
 * Plumbing shared by the dashboard Server Actions (lib/actions/*). Every action:
 *   1. editorContext(siteId): checks the session and the member's role (notFound otherwise),
 *   2. parseInput(schema, input): the same zod schema the form used, never trusting the browser,
 *   3. writes through ctx.db (forSite), then afterEdit(): audit entry, live tags, refresh().
 *
 * Edits change the draft rows only (D7). The public site changes on Publish, except the live
 * overlays: class seats/status (seats tag) and posts (posts tag), which update at once.
 */

export type EditorContext = {
  siteId: string;
  actor: SiteActor;
  db: TenantDb;
  defaultLocale: Locale;
};

const SITE_ID = /^[a-z0-9]{8,64}$/i;

export class InputError extends Error {
  constructor(readonly result: ActionResult) {
    super("Invalid input");
  }
}

export async function editorContext(siteId: unknown, roles: readonly MemberRole[] = ANY_SITE_ROLE): Promise<EditorContext> {
  if (typeof siteId !== "string" || !SITE_ID.test(siteId)) throw new InputError(errorResult("Unknown site"));
  const actor = await requireSiteAccess(siteId, roles);
  // A person saves a form every few seconds at most; this only stops scripts.
  await limitOrRefuse(`edit:${actor.userId}`, 300, 300);
  const db = forSite(siteId);
  const settings = await db.siteSettings.findFirst({ select: { defaultLocale: true } });
  return { siteId, actor, db, defaultLocale: settings?.defaultLocale ?? "en" };
}

/** Rate limit for dashboard actions: over the limit, the action answers with a friendly error. */
export async function limitOrRefuse(key: string, max: number, windowSeconds: number, message = "You're doing that very often. Please wait a few minutes and try again."): Promise<void> {
  if (!(await consumeRateLimit(key, max, windowSeconds))) throw new InputError(errorResult(message));
}

/** Field errors keyed by React Hook Form paths ("name.en", "schedule.0.end"). */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const parsed = schema.safeParse(sanitizeInput(input));
  if (!parsed.success) throw new InputError(errorResult("Please check the highlighted fields.", fieldErrorsOf(parsed.error)));
  return parsed.data;
}

/** Runs an action body and turns thrown InputErrors and unexpected failures into an ActionResult. */
export async function runAction(name: string, body: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await body();
  } catch (error) {
    if (error instanceof InputError) return error.result;
    unstable_rethrow(error); // notFound()/redirect() from requireSiteAccess keep propagating
    await reportError(error, { source: `action.${name}` });
    return errorResult("Something went wrong. Please try again.");
  }
}

export async function afterEdit(
  ctx: EditorContext,
  entry: { action: string; entity: string; entityId?: string | null; diff?: Prisma.InputJsonValue },
  live: { posts?: boolean; seats?: boolean } = {},
): Promise<void> {
  await writeAudit(ctx.siteId, { actorId: ctx.actor.userId, impersonatorId: ctx.actor.impersonatorId, ...entry });
  if (live.posts) updateTag(postsTag(ctx.siteId));
  if (live.seats) updateTag(seatsTag(ctx.siteId));
  refresh();
}

// ---------------------------------------------------------------- assets

/**
 * The ids must be this site's own uploads (forSite scopes the lookup), of the given kind.
 * Field errors land on `field`, so the form shows them next to the image picker.
 */
export async function assertOwnAssets(ctx: EditorContext, field: string, ids: readonly (string | null | undefined)[], kind: "image" | "pdf" | "any" = "image"): Promise<void> {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (wanted.length === 0) return;
  const mime = kind === "image" ? { startsWith: "image/" } : kind === "pdf" ? { equals: "application/pdf" } : undefined;
  const found = await ctx.db.asset.count({ where: { id: { in: wanted }, ...(mime ? { mime } : {}) } });
  if (found !== wanted.length) throw new InputError(errorResult("That file is no longer available. Please upload it again.", { [field]: "Upload the file again" }));
}
