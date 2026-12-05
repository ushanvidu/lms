import { z } from "zod";
import {
  contentSlugSchema,
  lkPhoneSchema,
  localizedListSchema,
  localizedRequiring,
  localizedSchema,
  methodPointsSchema,
  scheduleSchema,
  slugSchema,
  socialLinksSchema,
  statsSchema,
} from "@/lib/validation/common";
import { copyOverridesSchema } from "@/lib/validation/copy";
import type { DemoSite } from "./demo-sites";

/**
 * Runs the seed data through the same zod schemas the dashboard will use, so demo content
 * can never be something a teacher couldn't enter. Throws on the first invalid site.
 */
export function validateDemoSite(site: DemoSite): void {
  const required = localizedRequiring([site.settings.defaultLocale]);
  const unique = (values: string[], what: string) => {
    if (new Set(values).size !== values.length) throw new Error(`${site.slug}: duplicate ${what}`);
  };

  slugSchema.parse(site.slug);
  lkPhoneSchema.parse(site.settings.whatsapp);
  lkPhoneSchema.parse(site.settings.phone);
  socialLinksSchema.parse(site.settings.socialLinks);
  required.parse(site.settings.town);
  localizedListSchema.parse(site.settings.subjects);
  if (site.settings.copyOverrides) copyOverridesSchema.parse(site.settings.copyOverrides);
  if (!site.settings.enabledLocales.includes(site.settings.defaultLocale)) {
    throw new Error(`${site.slug}: defaultLocale must be one of enabledLocales`);
  }

  const p = site.profile;
  for (const field of [p.name, p.headline, p.bio, p.heroBadge]) required.parse(field);
  localizedListSchema.parse(p.qualifications);
  methodPointsSchema.parse(p.methodPoints);
  statsSchema.parse(p.stats);

  unique(site.venues.map((v) => v.key), "venue key");
  unique(site.classes.map((c) => c.slug), "class slug");
  unique(site.classes.map((c) => c.lmsClassId), "lmsClassId");
  unique(site.posts.map((c) => c.slug), "post slug");
  unique(site.resources.map((c) => c.slug), "resource slug");

  const venueKeys = new Set(site.venues.map((v) => v.key));
  for (const c of site.classes) {
    contentSlugSchema.parse(c.slug);
    required.parse(c.subject);
    required.parse(c.gradeOrBatch);
    if (c.description) localizedSchema.parse(c.description);
    scheduleSchema.parse(c.schedule);
    if (c.venueKey && !venueKeys.has(c.venueKey)) throw new Error(`${site.slug}/${c.slug}: unknown venue ${c.venueKey}`);
    if (c.mode === "PHYSICAL" && !c.venueKey) throw new Error(`${site.slug}/${c.slug}: physical class needs a venue`);
    if (c.seatsLeft > c.seatsTotal) throw new Error(`${site.slug}/${c.slug}: seatsLeft > seatsTotal`);
  }
  for (const r of site.results) {
    required.parse(r.exam);
    if (r.zScore !== undefined) z.string().regex(/^-?\d\.\d{4}$/).parse(r.zScore);
  }
  for (const t of site.testimonials) localizedSchema.parse(t.quote);
  for (const f of site.faqs) {
    required.parse(f.question);
    required.parse(f.answer);
  }
  for (const post of site.posts) {
    contentSlugSchema.parse(post.slug);
    required.parse(post.title);
    if (!post.body[site.settings.defaultLocale]?.length) throw new Error(`${site.slug}/${post.slug}: body missing in default locale`);
  }
  for (const r of site.resources) {
    contentSlugSchema.parse(r.slug);
    required.parse(r.title);
    z.url({ protocol: /^https$/ }).parse(r.url);
  }
}
