"use server";

import { z } from "zod";
import { themeAllowed } from "@/lib/plans";
import { DB_NULL } from "@/lib/db/tenant";
import { errorResult, okResult, type ActionResult } from "@/lib/dashboard/action-result";
import { afterEdit, assertOwnAssets, editorContext, parseInput, runAction } from "@/lib/dashboard/server";
import { LOCALES } from "@/lib/i18n/locales";
import { copyOverridesSchema } from "@/lib/validation/copy";
import {
  aboutSchema,
  contactSchema,
  detailsSchema,
  heroSchema,
  languagesSchema,
  sectionsSchema,
  seoSchema,
  statsSchema,
  themeSchema,
} from "@/lib/validation/dashboard";

/**
 * Site settings and teacher profile editors. Each saves one form; changes reach the public site
 * on the next Publish (D7). Audit actions start with "edit." so the dashboard can tell that there
 * are unpublished changes.
 */

export async function saveLanguages(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveLanguages", async () => {
    const ctx = await editorContext(siteId);
    const data = parseInput(languagesSchema, input);
    await ctx.db.siteSettings.update({ where: { siteId }, data });
    await afterEdit(ctx, { action: "edit.settings.languages", entity: "SiteSettings", entityId: siteId, diff: data });
    return okResult("Languages saved.");
  });
}

export async function saveDetails(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveDetails", async () => {
    const ctx = await editorContext(siteId);
    const data = parseInput(detailsSchema(ctx.defaultLocale), input);
    await ctx.db.siteSettings.update({ where: { siteId }, data: { town: data.town, district: data.district, subjects: data.subjects, levels: data.levels } });
    await afterEdit(ctx, { action: "edit.settings.details", entity: "SiteSettings", entityId: siteId });
    return okResult("Details saved.");
  });
}

export async function saveContact(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveContact", async () => {
    const ctx = await editorContext(siteId);
    const data = parseInput(contactSchema, input);
    await ctx.db.siteSettings.update({ where: { siteId }, data });
    await afterEdit(ctx, { action: "edit.settings.contact", entity: "SiteSettings", entityId: siteId });
    return okResult("Contact details saved.");
  });
}

export async function saveSections(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveSections", async () => {
    const ctx = await editorContext(siteId);
    const { order, enabled } = parseInput(sectionsSchema, input);
    await ctx.db.siteSettings.update({ where: { siteId }, data: { sectionOrder: order, enabledSections: enabled } });
    await afterEdit(ctx, { action: "edit.settings.sections", entity: "SiteSettings", entityId: siteId, diff: { order, enabled } });
    return okResult("Sections saved.");
  });
}

export async function saveTheme(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveTheme", async () => {
    const ctx = await editorContext(siteId);
    const t = parseInput(themeSchema, input);
    const site = await ctx.db.site.findUnique({ where: { id: siteId }, select: { plan: true } });
    if (!site || !themeAllowed(site.plan, t.preset)) return errorResult("That style is part of the Pro plan.", { preset: "Part of the Pro plan" });
    const tokenOverrides = {
      colorway: t.colorway,
      ...(t.colorway === "custom" && t.primary ? { primary: t.primary } : {}),
      ...(t.accent ? { accent: t.accent } : {}),
    };
    await ctx.db.siteSettings.update({ where: { siteId }, data: { themePreset: t.preset, tokenOverrides, fontPair: t.fontPair } });
    await afterEdit(ctx, { action: "edit.settings.theme", entity: "SiteSettings", entityId: siteId, diff: { preset: t.preset, ...tokenOverrides, fontPair: t.fontPair } });
    return okResult("Theme saved.");
  });
}

export async function saveSeo(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveSeo", async () => {
    const ctx = await editorContext(siteId);
    const { seoTitle, seoDescription } = parseInput(seoSchema, input);
    await ctx.db.siteSettings.update({ where: { siteId }, data: { seoTitle: seoTitle ?? DB_NULL, seoDescription: seoDescription ?? DB_NULL } });
    await afterEdit(ctx, { action: "edit.settings.seo", entity: "SiteSettings", entityId: siteId });
    return okResult("Search settings saved.");
  });
}

/** Site texts (copy overrides, D18). Empty tabs mean "use the built-in text". */
const copyFormSchema = z.record(z.string(), z.record(z.string(), z.string().optional()));

export async function saveCopy(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveCopy", async () => {
    const ctx = await editorContext(siteId);
    const raw = parseInput(copyFormSchema, input);
    const cleaned: Record<string, Record<string, string>> = {};
    for (const [key, byLocale] of Object.entries(raw)) {
      const entry: Record<string, string> = {};
      for (const l of LOCALES) if (byLocale[l]?.trim()) entry[l] = byLocale[l]!.trim();
      if (Object.keys(entry).length) cleaned[key] = entry;
    }
    const overrides = parseInput(copyOverridesSchema, cleaned);
    await ctx.db.siteSettings.update({ where: { siteId }, data: { copyOverrides: overrides } });
    await afterEdit(ctx, { action: "edit.settings.copy", entity: "SiteSettings", entityId: siteId, diff: { keys: Object.keys(overrides).length } });
    return okResult("Site texts saved.");
  });
}

// ---------------------------------------------------------------- teacher profile

export async function saveHero(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveHero", async () => {
    const ctx = await editorContext(siteId);
    const data = parseInput(heroSchema(ctx.defaultLocale), input);
    await assertOwnAssets(ctx, "portraitAssetId", [data.portraitAssetId]);
    await ctx.db.teacherProfile.update({
      where: { siteId },
      data: { name: data.name, headline: data.headline, heroBadge: data.heroBadge ?? DB_NULL, portraitAssetId: data.portraitAssetId },
    });
    await afterEdit(ctx, { action: "edit.profile.hero", entity: "TeacherProfile", entityId: siteId });
    return okResult("Saved.");
  });
}

export async function saveAbout(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveAbout", async () => {
    const ctx = await editorContext(siteId);
    const data = parseInput(aboutSchema(ctx.defaultLocale), input);
    await ctx.db.teacherProfile.update({
      where: { siteId },
      data: {
        bio: data.bio ?? {},
        qualifications: data.qualifications,
        methodPoints: data.methodPoints.map((p) => ({ title: p.title, body: p.body ?? {} })),
        introVideoId: data.introVideo,
      },
    });
    await afterEdit(ctx, { action: "edit.profile.about", entity: "TeacherProfile", entityId: siteId });
    return okResult("Saved.");
  });
}

export async function saveStats(siteId: string, input: unknown): Promise<ActionResult> {
  return runAction("saveStats", async () => {
    const ctx = await editorContext(siteId);
    const { stats } = parseInput(statsSchema(ctx.defaultLocale), input);
    await ctx.db.teacherProfile.update({
      where: { siteId },
      data: { stats: stats.map((s) => ({ value: s.value ?? 0, ...(s.suffix ? { suffix: s.suffix } : {}), label: s.label })) },
    });
    await afterEdit(ctx, { action: "edit.profile.stats", entity: "TeacherProfile", entityId: siteId });
    return okResult("Saved.");
  });
}
