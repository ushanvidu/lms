"use server";

import { unstable_rethrow } from "next/navigation";
import { themeAllowed } from "@/lib/plans";
import { requireSession } from "@/lib/auth/session";
import { draftHeadline } from "@/lib/content/headline";
import { DEFAULT_SECTION_ORDER } from "@/lib/content/sections";
import { createSiteWithOwner, isSlugTaken, listSitesForUser } from "@/lib/db/platform";
import { errorResult, fieldErrorsOf, okResult, type ActionResult } from "@/lib/dashboard/action-result";
import { afterEdit, assertOwnAssets, editorContext, parseInput, runAction } from "@/lib/dashboard/server";
import { isSuperAdmin } from "@/lib/auth/roles";
import { LOCALES } from "@/lib/i18n/locales";
import { slugSchema, type Localized } from "@/lib/validation/common";
import { cleanLocalized, onboardingSchema } from "@/lib/validation/dashboard";
import { sanitizeInput } from "@/lib/validation/sanitize";
import { consumeRateLimit } from "@/lib/db/rate-limit";
import { writeAudit } from "@/lib/db/site-content";
import { reportError } from "@/lib/monitoring/report";
import { z } from "zod";

/**
 * Onboarding wizard (app/dashboard/new). A teacher answers eight questions and gets a DRAFT site
 * with a generated headline, every section switched on (empty ones hide themselves) and the
 * chosen theme. Then: portrait, preview, Publish.
 */

/** Teachers normally get one site (from the LMS); a few more allow a second subject brand or a test. */
const MAX_OWNED_SITES = 3;

export type SlugCheck = { available: boolean; message: string };

export async function checkSlug(slug: string): Promise<SlugCheck> {
  await requireSession();
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return { available: false, message: parsed.error.issues[0]?.message ?? "Not a valid address" };
  return (await isSlugTaken(parsed.data)) ? { available: false, message: "Already taken. Try adding your town or subject." } : { available: true, message: "Available" };
}

export async function createSite(input: unknown): Promise<ActionResult> {
  try {
    const session = await requireSession();
    if (!(await consumeRateLimit(`create-site:${session.user.id}`, 5, 86_400))) return errorResult("You've created several sites today. Please try again tomorrow, or contact support.");
    const parsed = onboardingSchema.safeParse(sanitizeInput(input));
    if (!parsed.success) return errorResult("Please check the highlighted fields.", fieldErrorsOf(parsed.error));
    const v = parsed.data;

    const owned = (await listSitesForUser(session.user.id)).filter((m) => m.role === "OWNER").length;
    if (owned >= MAX_OWNED_SITES && !isSuperAdmin(session.user)) return errorResult(`You already have ${owned} sites. Contact support to add another.`);
    // New sites start on Basic (plans are bought in the LMS, which provisions Pro sites itself).
    if (!themeAllowed("BASIC", v.preset)) return errorResult("That style is part of the Pro plan.", { preset: "Part of the Pro plan" });
    if (await isSlugTaken(v.slug)) return errorResult("That address is taken.", { slug: "Already taken. Try adding your town or subject." });

    const locales = LOCALES.filter((l) => v.enabledLocales.includes(l));
    const subjects = v.subjects.map((s) => cleanLocalized(s)).filter((s): s is Localized => s !== null);
    const town = cleanLocalized(v.town) ?? {};
    const name = cleanLocalized(v.name) ?? {};

    const site = await createSiteWithOwner({
      slug: v.slug,
      ownerId: session.user.id,
      settings: {
        themePreset: v.preset,
        tokenOverrides: { colorway: v.colorway },
        sectionOrder: DEFAULT_SECTION_ORDER,
        enabledSections: DEFAULT_SECTION_ORDER,
        defaultLocale: v.defaultLocale,
        enabledLocales: locales,
        whatsapp: v.whatsapp,
        town,
        district: v.district || null,
        subjects,
        levels: v.levels,
      },
      profile: { name, headline: draftHeadline(subjects, v.levels, town, locales), bio: {} },
    });
    await writeAudit(site.id, { actorId: session.user.id, action: "site.create", entity: "Site", entityId: site.id, diff: { slug: v.slug, preset: v.preset } });
    return okResult("Your site is ready.", site.id);
  } catch (error) {
    unstable_rethrow(error);
    // A slug taken between the check and the insert hits the unique index.
    if (typeof error === "object" && error !== null && "code" in error && (error as { code: unknown }).code === "P2002") {
      return errorResult("That address is taken.", { slug: "Already taken. Try adding your town or subject." });
    }
    await reportError(error, { source: "action.createSite" });
    return errorResult("Something went wrong. Please try again.");
  }
}

/** Wizard step 2: the portrait, uploaded through /api/sites/{id}/assets (use=portrait). */
export async function setPortrait(siteId: string, assetId: unknown): Promise<ActionResult> {
  return runAction("setPortrait", async () => {
    const ctx = await editorContext(siteId);
    const id = parseInput(z.string().min(8).max(64).nullable(), assetId);
    await assertOwnAssets(ctx, "portraitAssetId", [id]);
    await ctx.db.teacherProfile.update({ where: { siteId }, data: { portraitAssetId: id } });
    await afterEdit(ctx, { action: "edit.profile.portrait", entity: "TeacherProfile", entityId: siteId });
    return okResult("Photo saved.");
  });
}
