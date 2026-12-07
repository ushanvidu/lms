"use client";

import { useMemo, useRef, useState } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { FileTextIcon, Loader2Icon, PlusIcon, Trash2Icon, UploadIcon } from "lucide-react";
import type { z } from "zod";
import { COPY } from "@/lib/i18n/copy";
import type { Locale } from "@/lib/i18n/locales";
import { uploadAsset } from "@/lib/media/browser";
import { saveClass, saveFaq, saveGalleryImage, saveResource, saveResult, saveTestimonial, saveVenue, saveVideo } from "@/lib/actions/collections";
import {
  classSchema,
  CLASS_STATUSES,
  faqSchema,
  galleryImageSchema,
  resourceSchema,
  resultSchema,
  testimonialSchema,
  venueSchema,
  videoSchema,
} from "@/lib/validation/dashboard";
import { emptyLocalized, pickText } from "@/lib/dashboard/form-values";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { CollectionEditor } from "@/components/dashboard/collection-editor";
import { EditorForm, useEditorForm, useFieldError } from "@/components/dashboard/form/editor-form";
import { CheckboxField, SelectField, SwitchField, TextField } from "@/components/dashboard/form/fields";
import { ImageField } from "@/components/dashboard/form/image-field";
import { LocalizedField, useSiteLocales } from "@/components/dashboard/form/localized-field";

/**
 * Editors for the site's lists. Each list shows items with drag handles; each item opens a form
 * in a dialog. Values arrive ready for the form (lib/dashboard/form-values.ts) from the page.
 */

type Item<V> = { id: string; values: V; thumbUrl?: string | null; fileUrl?: string | null };
const opts = <T extends string>(values: readonly T[], label: (v: T) => string) => values.map((value) => ({ value, label: label(value) }));
const titleOf = (v: unknown, l: Locale) => pickText(v, l);

// ---------------------------------------------------------------- classes

export type ClassValues = z.input<ReturnType<typeof classSchema>>;
export type VenueOption = { id: string; name: string };

const STATUS_LABEL: Record<(typeof CLASS_STATUSES)[number], string> = { DRAFT: "Hidden (draft)", OPEN: "Open for enrolment", FULL: "Full", CLOSED: "Closed (hidden)" };

export const EMPTY_CLASS: ClassValues = {
  slug: "",
  subject: emptyLocalized(),
  gradeOrBatch: emptyLocalized(),
  description: emptyLocalized(),
  syllabus: "LOCAL",
  medium: "SI",
  type: "THEORY",
  mode: "PHYSICAL",
  venueId: null,
  schedule: [{ day: 6, start: "08:00", end: "10:00" }],
  startDate: "",
  feeLkr: "",
  seatsTotal: "",
  enrollUrl: "",
  status: "OPEN",
};

function ClassForm({ siteId, id, values, venues, onDone }: { siteId: string; id: string | null; values: ClassValues; venues: VenueOption[]; onDone: () => void }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => classSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveClass(siteId, id, v), { onSaved: onDone });
  const schedule = useFieldArray({ control: api.form.control, name: "schedule" });
  const mode = useWatch({ control: api.form.control, name: "mode" });
  return (
    <EditorForm api={api} submitLabel={id ? "Save class" : "Add class"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <LocalizedField name="subject" label="Subject" required maxLength={80} placeholder="Combined Maths" />
        <LocalizedField name="gradeOrBatch" label="Grade or batch" required maxLength={80} placeholder="2027 A/L" />
      </div>
      <LocalizedField name="description" label="Description (optional)" multiline rows={3} maxLength={600} />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField name="type" label="Type" options={opts(["THEORY", "REVISION", "PAPER", "INDIVIDUAL"] as const, (v) => COPY[`class.type.${v}`].en)} />
        <SelectField name="medium" label="Medium" options={opts(["SI", "EN", "TA"] as const, (v) => COPY[`class.medium.${v}`].en)} />
        <SelectField name="syllabus" label="Syllabus" options={opts(["LOCAL", "CAMBRIDGE", "EDEXCEL", "OTHER"] as const, (v) => COPY[`class.syllabus.${v}`].en)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="mode" label="Where" options={opts(["PHYSICAL", "ONLINE", "HYBRID"] as const, (v) => COPY[`class.mode.${v}`].en)} />
        {mode !== "ONLINE" ? (
          <SelectField
            name="venueId"
            label="Venue"
            placeholder={venues.length ? "Choose…" : "Add a venue below first"}
            options={venues.map((v) => ({ value: v.id, label: v.name }))}
            hint="Venues are listed under the classes on this page."
          />
        ) : null}
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Weekly times (Sri Lanka time)</legend>
        {schedule.fields.map((f, i) => (
          <div key={f.id} className="flex flex-wrap items-end gap-2">
            <SelectField name={`schedule.${i}.day`} label="Day" numeric className="w-40" options={[1, 2, 3, 4, 5, 6, 0].map((d) => ({ value: String(d), label: COPY[`day.${d}` as "day.0"].en }))} />
            <TextField name={`schedule.${i}.start`} label="From" type="time" className="w-32" />
            <TextField name={`schedule.${i}.end`} label="To" type="time" className="w-32" />
            <Button type="button" size="icon" variant="ghost" aria-label={`Remove time ${i + 1}`} onClick={() => schedule.remove(i)}>
              <Trash2Icon aria-hidden />
            </Button>
          </div>
        ))}
        {schedule.fields.length < 14 ? (
          <Button type="button" size="sm" variant="outline" onClick={() => schedule.append({ day: 6, start: "08:00", end: "10:00" })}>
            <PlusIcon aria-hidden /> Add a time
          </Button>
        ) : null}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField name="feeLkr" label="Monthly fee (LKR)" inputMode="numeric" placeholder="3500" />
        <TextField name="seatsTotal" label="Seats" inputMode="numeric" />
        <TextField name="startDate" label="Starts on" type="date" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="status" label="Status" options={opts(CLASS_STATUSES, (v) => STATUS_LABEL[v])} hint="Full classes stay on your site with a “Full” label." />
        <TextField name="enrollUrl" label="Enrol link (optional)" inputMode="url" placeholder="https://" hint="Without one, Enrol opens WhatsApp." />
      </div>
      <TextField name="slug" label="Web address (optional)" placeholder="combined-maths-2027" hint="Leave empty to make one from the subject." />
    </EditorForm>
  );
}

export function ClassesEditor({ siteId, items, venues }: { siteId: string; items: Item<ClassValues>[]; venues: VenueOption[] }) {
  const { defaultLocale } = useSiteLocales();
  return (
    <CollectionEditor
      siteId={siteId}
      kind="class"
      noun="class"
      items={items.map(({ id, values: v }) => ({
        id,
        title: [titleOf(v.subject, defaultLocale), titleOf(v.gradeOrBatch, defaultLocale)].filter(Boolean).join(" · "),
        subtitle: v.schedule.map((s) => `${COPY[`day.${s.day}` as "day.0"].en.replace(/s$/, "")} ${s.start}`).join(", "),
        badges: v.status === "OPEN" ? null : <Badge variant={v.status === "FULL" ? "warning" : "secondary"}>{STATUS_LABEL[v.status]}</Badge>,
      }))}
      renderForm={(id, close) => <ClassForm siteId={siteId} id={id} venues={venues} values={items.find((i) => i.id === id)?.values ?? EMPTY_CLASS} onDone={close} />}
      emptyText="No classes yet. Add your first class with its weekly times."
    />
  );
}

export type VenueValues = z.input<ReturnType<typeof venueSchema>>;
const EMPTY_VENUE: VenueValues = { name: emptyLocalized(), address: emptyLocalized(), town: "", mapUrl: "" };

function VenueForm({ siteId, id, values, onDone }: { siteId: string; id: string | null; values: VenueValues; onDone: () => void }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => venueSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveVenue(siteId, id, v), { onSaved: onDone });
  return (
    <EditorForm api={api} submitLabel={id ? "Save venue" : "Add venue"}>
      <LocalizedField name="name" label="Name" required maxLength={80} placeholder="Sipsala Institute" />
      <LocalizedField name="address" label="Address" multiline rows={2} maxLength={200} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="town" label="Town (English)" placeholder="Nugegoda" />
        <TextField name="mapUrl" label="Google Maps link" inputMode="url" placeholder="https://maps.app.goo.gl/…" />
      </div>
    </EditorForm>
  );
}

export function VenuesEditor({ siteId, items }: { siteId: string; items: Item<VenueValues>[] }) {
  const { defaultLocale } = useSiteLocales();
  return (
    <CollectionEditor
      siteId={siteId}
      kind="venue"
      noun="venue"
      items={items.map(({ id, values: v }) => ({ id, title: titleOf(v.name, defaultLocale), subtitle: v.town }))}
      renderForm={(id, close) => <VenueForm siteId={siteId} id={id} values={items.find((i) => i.id === id)?.values ?? EMPTY_VENUE} onDone={close} />}
      emptyText="No venues yet. Add the halls or institutes where you teach."
    />
  );
}

// ---------------------------------------------------------------- results

export type ResultValues = z.input<ReturnType<typeof resultSchema>>;
const EMPTY_RESULT: ResultValues = {
  year: String(new Date().getFullYear()),
  exam: emptyLocalized(),
  studentName: "",
  school: "",
  rankType: "",
  rank: "",
  grade: "",
  zScore: "",
  photoAssetId: null,
  consentGiven: false,
};

function ResultForm({ siteId, id, values, photoUrl, onDone }: { siteId: string; id: string | null; values: ResultValues; photoUrl: string | null; onDone: () => void }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => resultSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveResult(siteId, id, v), { onSaved: onDone });
  return (
    <EditorForm api={api} submitLabel={id ? "Save result" : "Add result"}>
      <p className="rounded-md bg-muted p-3 text-sm">Only add real results of your own students, as they appear on the results sheet.</p>
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <TextField name="year" label="Year" inputMode="numeric" />
        <LocalizedField name="exam" label="Exam" required maxLength={80} placeholder="A/L Combined Maths" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="studentName" label="Student's name" />
        <TextField name="school" label="School (optional)" />
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <TextField name="grade" label="Grade" placeholder="A" />
        <TextField name="zScore" label="Z-score" inputMode="decimal" placeholder="2.8456" />
        <SelectField
          name="rankType"
          label="Rank"
          options={[
            { value: "", label: "None" },
            { value: "ISLAND", label: "Island rank" },
            { value: "DISTRICT", label: "District rank" },
          ]}
        />
        <TextField name="rank" label="Rank number" inputMode="numeric" />
      </div>
      <ImageField siteId={siteId} name="photoAssetId" use="result" label="Student photo (optional)" initialUrl={photoUrl} />
      <CheckboxField name="consentGiven" label="The student (or a parent) agreed to show this result and photo on my site." hint="Without this, the photo is never shown." />
    </EditorForm>
  );
}

export function ResultsEditor({ siteId, items }: { siteId: string; items: Item<ResultValues>[] }) {
  const { defaultLocale } = useSiteLocales();
  return (
    <CollectionEditor
      siteId={siteId}
      kind="result"
      noun="result"
      items={items.map(({ id, values: v, thumbUrl }) => ({
        id,
        title: `${v.studentName} · ${titleOf(v.exam, defaultLocale)}`,
        subtitle: [v.year, v.grade, v.zScore ? `Z ${v.zScore}` : "", v.rank ? `${v.rankType === "ISLAND" ? "Island" : "District"} rank ${v.rank}` : ""].filter(Boolean).join(" · "),
        thumbUrl: thumbUrl ?? null,
        badges: v.photoAssetId && !v.consentGiven ? <Badge variant="warning">Photo hidden: no consent</Badge> : null,
      }))}
      renderForm={(id, close) => {
        const item = items.find((i) => i.id === id);
        return <ResultForm siteId={siteId} id={id} values={item?.values ?? EMPTY_RESULT} photoUrl={item?.thumbUrl ?? null} onDone={close} />;
      }}
      emptyText="No results yet. Add real results from your past students."
    />
  );
}

// ---------------------------------------------------------------- testimonials

export type TestimonialValues = z.input<ReturnType<typeof testimonialSchema>>;
const EMPTY_TESTIMONIAL: TestimonialValues = { name: "", batch: "", result: "", quote: emptyLocalized(), consentGiven: false };

function TestimonialForm({ siteId, id, values, onDone }: { siteId: string; id: string | null; values: TestimonialValues; onDone: () => void }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => testimonialSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveTestimonial(siteId, id, v), { onSaved: onDone });
  return (
    <EditorForm api={api} submitLabel={id ? "Save testimonial" : "Add testimonial"}>
      <p className="rounded-md bg-muted p-3 text-sm">Use the student&apos;s or parent&apos;s own words. Testimonials show only with their permission.</p>
      <LocalizedField name="quote" label="What they said" required multiline rows={4} maxLength={600} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField name="name" label="Name" />
        <TextField name="batch" label="Batch (optional)" placeholder="2025 A/L" />
        <TextField name="result" label="Result (optional)" placeholder="A · Z 2.41" />
      </div>
      <CheckboxField name="consentGiven" label="They agreed to have this shown on my site." hint="Testimonials without permission stay hidden." />
    </EditorForm>
  );
}

export function TestimonialsEditor({ siteId, items }: { siteId: string; items: Item<TestimonialValues>[] }) {
  const { defaultLocale } = useSiteLocales();
  return (
    <CollectionEditor
      siteId={siteId}
      kind="testimonial"
      noun="testimonial"
      items={items.map(({ id, values: v }) => ({
        id,
        title: v.name,
        subtitle: titleOf(v.quote, defaultLocale),
        badges: v.consentGiven ? null : <Badge variant="warning">Hidden: no permission</Badge>,
      }))}
      renderForm={(id, close) => <TestimonialForm siteId={siteId} id={id} values={items.find((i) => i.id === id)?.values ?? EMPTY_TESTIMONIAL} onDone={close} />}
      emptyText="No testimonials yet."
    />
  );
}

// ---------------------------------------------------------------- resources

export type ResourceValues = z.input<ReturnType<typeof resourceSchema>>;
const EMPTY_RESOURCE: ResourceValues = { slug: "", title: emptyLocalized(), description: emptyLocalized(), type: "PDF", url: "", assetId: null, gated: false };

function PdfField({ siteId, fileUrl }: { siteId: string; fileUrl: string | null }) {
  const { setValue } = useFormContext();
  const assetId = useWatch({ name: "assetId" }) as string | null;
  const error = useFieldError("url");
  const [file, setFile] = useState<{ url: string; label: string } | null>(fileUrl ? { url: fileUrl, label: "Current file" } : null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <Label>File</Label>
      <div className="flex flex-wrap items-center gap-2">
        {assetId && file ? (
          <a href={file.url} target="_blank" rel="noopener" className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
            <FileTextIcon className="size-4" aria-hidden /> {file.label}
          </a>
        ) : null}
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : <UploadIcon aria-hidden />} {assetId ? "Replace PDF" : "Upload PDF"}
        </Button>
        {assetId ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setValue("assetId", null, { shouldDirty: true })}>
            Remove
          </Button>
        ) : null}
        <input
          ref={input}
          type="file"
          accept="application/pdf"
          className="sr-only"
          aria-label="Upload a PDF"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true);
            setProblem(null);
            try {
              const asset = await uploadAsset(siteId, f, "document", f.name);
              setValue("assetId", asset.id, { shouldDirty: true, shouldValidate: true });
              setValue("type", "PDF", { shouldDirty: true });
              setFile({ url: asset.url, label: `${f.name} · ${Math.round(asset.size / 1024)} KB` });
            } catch (err) {
              setProblem(err instanceof Error ? err.message : "Upload failed.");
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">A PDF up to 4 MB. Or paste a link below instead (Google Drive, YouTube…).</p>
      {problem || error ? <p className="text-xs font-medium text-destructive">{problem ?? error}</p> : null}
    </div>
  );
}

function ResourceForm({ siteId, id, values, fileUrl, gating, onDone }: { siteId: string; id: string | null; values: ResourceValues; fileUrl: string | null; gating: boolean; onDone: () => void }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => resourceSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveResource(siteId, id, v), { onSaved: onDone });
  const assetId = useWatch({ control: api.form.control, name: "assetId" });
  return (
    <EditorForm api={api} submitLabel={id ? "Save resource" : "Add resource"}>
      <LocalizedField name="title" label="Title" required maxLength={120} placeholder="2024 A/L model paper" />
      <LocalizedField name="description" label="Description (optional)" multiline rows={2} maxLength={400} />
      <PdfField siteId={siteId} fileUrl={fileUrl} />
      {!assetId ? (
        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <TextField name="url" label="Or a link" inputMode="url" placeholder="https://" />
          <SelectField name="type" label="Kind" options={opts(["PDF", "DOC", "IMAGE", "LINK", "OTHER"] as const, (v) => ({ PDF: "PDF", DOC: "Document", IMAGE: "Image", LINK: "Web link", OTHER: "Other" })[v])} />
        </div>
      ) : null}
      <SwitchField
        name="gated"
        label="Ask for a phone number first"
        hint={gating ? "Visitors leave their name and phone number, then download it. They appear in Enquiries." : "On Basic, visitors ask for it on WhatsApp. On Pro, they leave their name and phone number and download it straight away."}
      />
      <TextField name="slug" label="Web address (optional)" placeholder="2024-al-model-paper" />
    </EditorForm>
  );
}

/** `gating`: the plan includes the "get it free" form (lib/plans.ts). */
export function ResourcesEditor({ siteId, items, gating }: { siteId: string; items: Item<ResourceValues>[]; gating: boolean }) {
  const { defaultLocale } = useSiteLocales();
  return (
    <CollectionEditor
      siteId={siteId}
      kind="resource"
      noun="resource"
      items={items.map(({ id, values: v }) => ({
        id,
        title: titleOf(v.title, defaultLocale),
        subtitle: v.assetId ? "Uploaded PDF" : v.url,
        badges: v.gated ? <Badge variant="secondary">Asks for phone</Badge> : null,
      }))}
      renderForm={(id, close) => {
        const item = items.find((i) => i.id === id);
        return <ResourceForm siteId={siteId} id={id} values={item?.values ?? EMPTY_RESOURCE} fileUrl={item?.fileUrl ?? null} gating={gating} onDone={close} />;
      }}
      emptyText="No resources yet. Share past papers, notes or useful links."
    />
  );
}

// ---------------------------------------------------------------- videos, gallery, FAQ

export type VideoValues = z.input<ReturnType<typeof videoSchema>>;
const EMPTY_VIDEO: VideoValues = { youtube: "", title: emptyLocalized(), description: emptyLocalized(), uploadDate: "" };

function VideoForm({ siteId, id, values, onDone }: { siteId: string; id: string | null; values: VideoValues; onDone: () => void }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => videoSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveVideo(siteId, id, v), { onSaved: onDone });
  return (
    <EditorForm api={api} submitLabel={id ? "Save video" : "Add video"}>
      <TextField name="youtube" label="YouTube link" inputMode="url" placeholder="https://youtu.be/…" />
      <LocalizedField name="title" label="Title" required maxLength={120} />
      <LocalizedField name="description" label="Description (optional)" multiline rows={2} maxLength={400} />
      <TextField name="uploadDate" label="Uploaded on (optional)" type="date" hint="Helps Google show your video in search." className="sm:w-56" />
    </EditorForm>
  );
}

export function VideosEditor({ siteId, items }: { siteId: string; items: Item<VideoValues>[] }) {
  const { defaultLocale } = useSiteLocales();
  return (
    <CollectionEditor
      siteId={siteId}
      kind="video"
      noun="video"
      items={items.map(({ id, values: v, thumbUrl }) => ({ id, title: titleOf(v.title, defaultLocale), subtitle: v.youtube, thumbUrl: thumbUrl ?? null }))}
      renderForm={(id, close) => <VideoForm siteId={siteId} id={id} values={items.find((i) => i.id === id)?.values ?? EMPTY_VIDEO} onDone={close} />}
      emptyText="No videos yet. Add lesson samples from your YouTube channel."
    />
  );
}

export type GalleryValues = z.input<typeof galleryImageSchema>;

function GalleryForm({ siteId, id, values, photoUrl, onDone }: { siteId: string; id: string | null; values: GalleryValues; photoUrl: string | null; onDone: () => void }) {
  const api = useEditorForm(galleryImageSchema, values, (v) => saveGalleryImage(siteId, id, v), { onSaved: onDone });
  return (
    <EditorForm api={api} submitLabel={id ? "Save photo" : "Add photo"}>
      <ImageField siteId={siteId} name="assetId" use="gallery" label="Photo" initialUrl={photoUrl} hint="Class sessions, your hall, prize givings. Ask before showing students' faces." />
      <LocalizedField name="caption" label="Caption (optional)" maxLength={160} />
    </EditorForm>
  );
}

export function GalleryEditor({ siteId, items }: { siteId: string; items: Item<GalleryValues>[] }) {
  const { defaultLocale } = useSiteLocales();
  return (
    <CollectionEditor
      siteId={siteId}
      kind="gallery"
      noun="photo"
      items={items.map(({ id, values: v, thumbUrl }) => ({ id, title: titleOf(v.caption, defaultLocale) || "Photo", thumbUrl: thumbUrl ?? null }))}
      renderForm={(id, close) => {
        const item = items.find((i) => i.id === id);
        return <GalleryForm siteId={siteId} id={id} values={item?.values ?? { assetId: "", caption: emptyLocalized() }} photoUrl={item?.thumbUrl ?? null} onDone={close} />;
      }}
      emptyText="No photos yet."
    />
  );
}

export type FaqValues = z.input<ReturnType<typeof faqSchema>>;

function FaqForm({ siteId, id, values, onDone }: { siteId: string; id: string | null; values: FaqValues; onDone: () => void }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => faqSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveFaq(siteId, id, v), { onSaved: onDone });
  return (
    <EditorForm api={api} submitLabel={id ? "Save question" : "Add question"}>
      <LocalizedField name="question" label="Question" required maxLength={200} placeholder="Do you take students mid-year?" />
      <LocalizedField name="answer" label="Answer" required multiline rows={4} maxLength={1500} />
    </EditorForm>
  );
}

export function FaqEditor({ siteId, items }: { siteId: string; items: Item<FaqValues>[] }) {
  const { defaultLocale } = useSiteLocales();
  return (
    <CollectionEditor
      siteId={siteId}
      kind="faq"
      noun="question"
      items={items.map(({ id, values: v }) => ({ id, title: titleOf(v.question, defaultLocale), subtitle: titleOf(v.answer, defaultLocale) }))}
      renderForm={(id, close) => <FaqForm siteId={siteId} id={id} values={items.find((i) => i.id === id)?.values ?? { question: emptyLocalized(), answer: emptyLocalized() }} onDone={close} />}
      emptyText="No questions yet. Add what parents ask you most, like fees, timings and mid-year joining."
    />
  );
}
