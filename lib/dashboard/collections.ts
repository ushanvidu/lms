import type { TenantDb } from "@/lib/db/tenant";
import type { Locale } from "@/lib/i18n/locales";
import { scheduleSchema } from "@/lib/validation/common";
import { dateToColomboLocal } from "@/lib/validation/dashboard";
import { assetPreviews } from "@/lib/dashboard/queries";
import { num, pickText, str, toLocalizedForm } from "@/lib/dashboard/form-values";
import type {
  ClassValues,
  FaqValues,
  GalleryValues,
  ResourceValues,
  ResultValues,
  TestimonialValues,
  VenueValues,
  VideoValues,
} from "@/components/dashboard/editors/collection-editors";

/**
 * Database rows -> list-editor props (form values + thumbnails). Server only; every query goes
 * through the page's forSite client.
 */

/** A date column as "yyyy-mm-dd" in Sri Lanka time (dates are stored at local midnight). */
const localDay = (d: Date | null) => (d ? dateToColomboLocal(d).slice(0, 10) : "");

export async function loadClasses(db: TenantDb, defaultLocale: Locale) {
  const [classes, venues] = await Promise.all([db.class.findMany({ orderBy: { sortOrder: "asc" } }), db.venue.findMany({ orderBy: { sortOrder: "asc" } })]);
  return {
    classes: classes.map((c) => {
      const schedule = scheduleSchema.safeParse(c.schedule);
      const values: ClassValues = {
        slug: c.slug,
        subject: toLocalizedForm(c.subject),
        gradeOrBatch: toLocalizedForm(c.gradeOrBatch),
        description: toLocalizedForm(c.description),
        syllabus: c.syllabus,
        medium: c.medium,
        type: c.type,
        mode: c.mode,
        venueId: c.venueId,
        schedule: schedule.success ? schedule.data : [],
        startDate: localDay(c.startDate),
        feeLkr: num(c.feeLkr),
        seatsTotal: num(c.seatsTotal),
        enrollUrl: str(c.enrollUrl),
        status: c.status,
      };
      return { id: c.id, values };
    }),
    venues: venues.map((v) => {
      const values: VenueValues = { name: toLocalizedForm(v.name), address: toLocalizedForm(v.address), town: v.town, mapUrl: str(v.mapUrl) };
      return { id: v.id, values };
    }),
    venueOptions: venues.map((v) => ({ id: v.id, name: pickText(v.name, defaultLocale) || v.town })),
  };
}

export async function loadResults(db: TenantDb) {
  const rows = await db.result.findMany({ orderBy: [{ sortOrder: "asc" }, { year: "desc" }] });
  const assets = await assetPreviews(db, rows.map((r) => r.photoAssetId));
  return rows.map((r) => {
    const values: ResultValues = {
      year: String(r.year),
      exam: toLocalizedForm(r.exam),
      studentName: r.studentName,
      school: str(r.school),
      rankType: r.rankType ?? "",
      rank: num(r.rank),
      grade: str(r.grade),
      zScore: r.zScore ? r.zScore.toString() : "",
      photoAssetId: r.photoAssetId,
      consentGiven: r.consentGiven,
    };
    return { id: r.id, values, thumbUrl: r.photoAssetId ? (assets[r.photoAssetId]?.url ?? null) : null };
  });
}

export async function loadTestimonials(db: TenantDb) {
  const rows = await db.testimonial.findMany({ orderBy: { sortOrder: "asc" } });
  return rows.map((t) => {
    const values: TestimonialValues = { name: t.name, batch: str(t.batch), result: str(t.result), quote: toLocalizedForm(t.quote), consentGiven: t.consentGiven };
    return { id: t.id, values };
  });
}

export async function loadResources(db: TenantDb) {
  const rows = await db.resource.findMany({ orderBy: { sortOrder: "asc" } });
  const assets = await assetPreviews(db, rows.map((r) => r.assetId));
  return rows.map((r) => {
    const values: ResourceValues = {
      slug: r.slug,
      title: toLocalizedForm(r.title),
      description: toLocalizedForm(r.description),
      type: r.type,
      url: str(r.url),
      assetId: r.assetId,
      gated: r.gated,
    };
    return { id: r.id, values, fileUrl: r.assetId ? (assets[r.assetId]?.url ?? null) : null };
  });
}

export async function loadVideos(db: TenantDb) {
  const rows = await db.video.findMany({ orderBy: { sortOrder: "asc" } });
  return rows.map((v) => {
    const values: VideoValues = { youtube: `https://youtu.be/${v.youtubeId}`, title: toLocalizedForm(v.title), description: toLocalizedForm(v.description), uploadDate: localDay(v.uploadDate) };
    return { id: v.id, values, thumbUrl: `https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg` };
  });
}

export async function loadGallery(db: TenantDb) {
  const rows = await db.galleryImage.findMany({ orderBy: { sortOrder: "asc" } });
  const assets = await assetPreviews(db, rows.map((g) => g.assetId));
  return rows.map((g) => {
    const values: GalleryValues = { assetId: g.assetId, caption: toLocalizedForm(g.caption) };
    return { id: g.id, values, thumbUrl: assets[g.assetId]?.url ?? null };
  });
}

export async function loadFaqs(db: TenantDb) {
  const rows = await db.faq.findMany({ orderBy: { sortOrder: "asc" } });
  return rows.map((f) => {
    const values: FaqValues = { question: toLocalizedForm(f.question), answer: toLocalizedForm(f.answer) };
    return { id: f.id, values };
  });
}
