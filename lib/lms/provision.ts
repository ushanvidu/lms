import { revalidateTag } from "next/cache";
import { auth } from "@/lib/auth/server";
import { createLmsLoginLink } from "@/lib/auth/lms-login";
import { siteTag } from "@/lib/content/queries";
import { DEFAULT_SECTION_ORDER } from "@/lib/content/sections";
import { createSiteWithOwner, findSiteByExternalId, findUserForTeacher, setUserLmsFields, slugsStartingWith, updateSitePlan, writePlatformAudit } from "@/lib/db/platform";
import { slugify, uniqueSlug } from "@/lib/dashboard/slug";
import { env, platformOrigins } from "@/lib/env";
import { applyLmsClasses, fetchLmsClasses } from "@/lib/lms/sync";
import { PRESETS } from "@/lib/theme/presets";
import { canonicalSiteOrigin } from "@/lib/tenancy/route";
import { slugSchema } from "@/lib/validation/common";
import { wantedSlug, type ProvisionInput } from "@/lib/validation/lms";

/**
 * POST /api/provision (D3): the LMS sold a teacher an account. Idempotent on the teacher's LMS id:
 * the first call creates the user (or links an existing account with the same email), a DRAFT site
 * with default settings, and imports their LMS classes as drafts; later calls only apply a plan
 * change. Every call returns a fresh single-use login link.
 */
export class ProvisionConflict extends Error {}

export type ProvisionResult = {
  created: boolean;
  siteId: string;
  slug: string;
  plan: "BASIC" | "PRO";
  dashboardUrl: string;
  siteUrl: string;
  loginUrl: string;
  loginExpiresAt: string;
};

export async function provisionTeacher(input: ProvisionInput): Promise<ProvisionResult> {
  const { PLATFORM_DOMAIN } = env();
  const app = platformOrigins(PLATFORM_DOMAIN).app;
  const existing = await findSiteByExternalId(input.externalId);

  if (existing) {
    const ownerId = existing.memberships[0]?.userId;
    if (!ownerId) throw new ProvisionConflict("This teacher's site has no owner. Ask an administrator.");
    if (existing.plan !== input.plan) {
      await updateSitePlan(existing.id, input.plan);
      await writePlatformAudit(existing.id, "lms.plan", "Site", existing.id, { from: existing.plan, to: input.plan });
      revalidateTag(siteTag(existing.id), "max");
    }
    const login = await createLmsLoginLink(ownerId, `/sites/${existing.id}`);
    return result(false, { ...existing, plan: input.plan }, login, app, PLATFORM_DOMAIN);
  }

  const userId = await teacherUser(input);
  const classes = (await fetchLmsClasses(input.externalId)) ?? [];
  const subjects = [...new Set(classes.map((c) => c.subject))].slice(0, 10).map((en) => ({ en }));
  const slug = await freeSlug(input);

  let site: { id: string; slug: string };
  try {
    site = await createSiteWithOwner({
      slug,
      ownerId: userId,
      externalId: input.externalId,
      plan: input.plan,
      auditAction: "lms.provision",
      settings: {
        themePreset: "SCHOLAR",
        tokenOverrides: { colorway: PRESETS.scholar.colorways[0].id },
        sectionOrder: DEFAULT_SECTION_ORDER,
        enabledSections: DEFAULT_SECTION_ORDER,
        defaultLocale: input.locale,
        enabledLocales: [input.locale],
        whatsapp: input.phone ?? null,
        town: {},
        subjects,
        levels: [],
      },
      profile: { name: { [input.locale]: input.name }, headline: {}, bio: {} },
    });
  } catch (error) {
    // Two calls for the same teacher at once: the second loses on Site.externalId and answers
    // like a repeat call.
    if (isUniqueViolation(error)) return provisionTeacher(input);
    throw error;
  }
  if (classes.length > 0) await applyLmsClasses(site.id, classes);
  const login = await createLmsLoginLink(userId, `/sites/${site.id}`);
  return result(true, { ...site, plan: input.plan, customDomain: null, domainStatus: "NONE" }, login, app, PLATFORM_DOMAIN);
}

async function teacherUser(input: ProvisionInput): Promise<string> {
  const user = await findUserForTeacher(input.externalId, input.email);
  if (user) {
    if (user.externalId && user.externalId !== input.externalId) throw new ProvisionConflict("This email already belongs to another LMS teacher.");
    if (user.banned) throw new ProvisionConflict("This account is suspended.");
    if (!user.externalId) await setUserLmsFields(user.id, { externalId: input.externalId, phone: input.phone });
    return user.id;
  }
  // Through Better Auth's own adapter, so its id format and hooks apply. No password: the teacher
  // signs in with the LMS link (and can set one later).
  const ctx = await auth.$context;
  const created = await ctx.internalAdapter.createUser({ name: input.name, email: input.email, emailVerified: true }, { method: "lms-provision" });
  await setUserLmsFields(created.id, { externalId: input.externalId, phone: input.phone });
  return created.id;
}

async function freeSlug(input: ProvisionInput): Promise<string> {
  const fromName = slugify(input.name, 36);
  const base = wantedSlug(input.slug) ?? (slugSchema.safeParse(fromName).success ? fromName : "teacher");
  const slug = uniqueSlug(base, await slugsStartingWith(base), "teacher");
  return slugSchema.safeParse(slug).success ? slug : `teacher-${Date.now().toString(36)}`;
}

function result(
  created: boolean,
  site: { id: string; slug: string; plan: "BASIC" | "PRO"; customDomain: string | null; domainStatus: "NONE" | "PENDING" | "VERIFIED" | "FAILED" },
  login: { url: string; expiresAt: Date },
  app: string,
  platformDomain: string,
): ProvisionResult {
  return {
    created,
    siteId: site.id,
    slug: site.slug,
    plan: site.plan,
    dashboardUrl: `${app}/sites/${site.id}`,
    siteUrl: canonicalSiteOrigin(site, platformDomain),
    loginUrl: login.url,
    loginExpiresAt: login.expiresAt.toISOString(),
  };
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: unknown }).code === "P2002";
}
