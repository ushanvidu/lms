"use client";

import { useMemo, useState, useTransition } from "react";
import { useFieldArray, useWatch } from "react-hook-form";
import { EyeOffIcon, PlusIcon, Trash2Icon } from "lucide-react";
import type { z } from "zod";
import { LOCALE_LABELS, LOCALES } from "@/lib/i18n/locales";
import { COPY } from "@/lib/i18n/copy";
import { CLASS_LEVELS } from "@/lib/content/levels";
import { SOCIAL_NETWORKS } from "@/lib/validation/common";
import { contactSchema, detailsSchema, DISTRICTS, languagesSchema, SECTION_KEYS, seoSchema } from "@/lib/validation/dashboard";
import { saveContact, saveDetails, saveLanguages, saveSections, saveSeo } from "@/lib/actions/settings";
import { emptyLocalized } from "@/lib/dashboard/form-values";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { EditorForm, FormStatus, useEditorForm, type SaveStatus } from "@/components/dashboard/form/editor-form";
import { ChoiceChips, SelectField, TextField } from "@/components/dashboard/form/fields";
import { LocalizedField, useSiteLocales } from "@/components/dashboard/form/localized-field";
import { SortableList } from "@/components/dashboard/sortable-list";

// ---------------------------------------------------------------- languages and details

export type LanguagesValues = z.input<typeof languagesSchema>;
export type DetailsValues = z.input<ReturnType<typeof detailsSchema>>;

export function LanguagesEditor({ siteId, values }: { siteId: string; values: LanguagesValues }) {
  const api = useEditorForm(languagesSchema, values, (v) => saveLanguages(siteId, v));
  const options = LOCALES.map((l) => ({ value: l, label: `${LOCALE_LABELS[l].native}${l === "en" ? "" : ` (${LOCALE_LABELS[l].english})`}` }));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Languages</CardTitle>
        <CardDescription>Your main language opens at your address; the others at /si and /ta. Every text field then gets a tab per language.</CardDescription>
      </CardHeader>
      <CardContent>
        <EditorForm api={api}>
          <SelectField name="defaultLocale" label="Main language" options={options} />
          <ChoiceChips name="enabledLocales" label="Languages on your site" options={options} />
        </EditorForm>
      </CardContent>
    </Card>
  );
}

const LEVEL_OPTIONS = CLASS_LEVELS.map((l) => ({ value: l, label: COPY[`level.${l}`].en }));

export function DetailsEditor({ siteId, values }: { siteId: string; values: DetailsValues }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => detailsSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveDetails(siteId, v));
  const subjects = useFieldArray({ control: api.form.control, name: "subjects" });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Subjects, levels and town</CardTitle>
        <CardDescription>Used for your page title on Google, e.g. “Combined Maths A/L classes in Nugegoda”.</CardDescription>
      </CardHeader>
      <CardContent>
        <EditorForm api={api}>
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Subjects</legend>
            {subjects.fields.map((f, i) => (
              <div key={f.id} className="flex items-start gap-2">
                <LocalizedField name={`subjects.${i}`} label={`Subject ${i + 1}`} required maxLength={60} className="flex-1" />
                <Button type="button" size="icon" variant="ghost" className="mt-6" aria-label={`Remove subject ${i + 1}`} onClick={() => subjects.remove(i)} disabled={subjects.fields.length === 1}>
                  <Trash2Icon aria-hidden />
                </Button>
              </div>
            ))}
            {subjects.fields.length < 10 ? (
              <Button type="button" size="sm" variant="outline" onClick={() => subjects.append(emptyLocalized())}>
                <PlusIcon aria-hidden /> Add subject
              </Button>
            ) : null}
          </fieldset>
          <ChoiceChips name="levels" label="Levels you teach" options={LEVEL_OPTIONS} />
          <LocalizedField name="town" label="Town" required maxLength={60} placeholder="Nugegoda" />
          <SelectField name="district" label="District" placeholder="Choose…" options={DISTRICTS.map((d) => ({ value: d, label: d }))} />
        </EditorForm>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------- contact

export type ContactValues = z.input<typeof contactSchema>;

const NETWORK_LABEL: Record<(typeof SOCIAL_NETWORKS)[number], string> = {
  facebook: "Facebook",
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  whatsapp_channel: "WhatsApp channel",
  telegram: "Telegram",
  linkedin: "LinkedIn",
  x: "X",
};

export function ContactEditor({ siteId, values }: { siteId: string; values: ContactValues }) {
  const api = useEditorForm(contactSchema, values, (v) => saveContact(siteId, v));
  const links = useFieldArray({ control: api.form.control, name: "socialLinks" });
  return (
    <EditorForm api={api}>
      <Card>
        <CardHeader>
          <CardTitle>How parents reach you</CardTitle>
          <CardDescription>WhatsApp is the main button on your site. Numbers can be written as 077 123 4567.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <TextField name="whatsapp" label="WhatsApp number" inputMode="tel" autoComplete="tel" placeholder="077 123 4567" />
          <TextField name="phone" label="Phone (optional)" inputMode="tel" placeholder="011 234 5678" hint="Leave empty to use the WhatsApp number." />
          <TextField name="email" label="Email (optional)" type="email" inputMode="email" className="sm:col-span-2" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Google</CardTitle>
          <CardDescription>Your Google Business Profile link puts a map and reviews button on your site.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <TextField name="googleBusinessUrl" label="Google Business Profile link" inputMode="url" placeholder="https://maps.app.goo.gl/…" hint="On Google Maps, open your profile, tap Share and copy the link." />
          <TextField name="googleReviewUrl" label="“Write a review” link" inputMode="url" placeholder="https://g.page/r/…/review" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Social media</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {links.fields.map((f, i) => (
            <div key={f.id} className="flex items-end gap-2">
              <SelectField name={`socialLinks.${i}.network`} label="Network" className="w-44" options={SOCIAL_NETWORKS.map((n) => ({ value: n, label: NETWORK_LABEL[n] }))} />
              <TextField name={`socialLinks.${i}.url`} label="Link" inputMode="url" placeholder="https://" className="flex-1" />
              <Button type="button" size="icon" variant="ghost" aria-label={`Remove link ${i + 1}`} onClick={() => links.remove(i)}>
                <Trash2Icon aria-hidden />
              </Button>
            </div>
          ))}
          {links.fields.length < 12 ? (
            <Button type="button" size="sm" variant="outline" onClick={() => links.append({ network: "facebook", url: "" })}>
              <PlusIcon aria-hidden /> Add link
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </EditorForm>
  );
}

// ---------------------------------------------------------------- sections

type SectionKey = (typeof SECTION_KEYS)[number];

const SECTION_LABEL: Record<SectionKey, { label: string; hint: string }> = {
  HERO: { label: "Top of page", hint: "Always first" },
  RESULTS_COUNTERS: { label: "Results counters", hint: "Profile → Results counters" },
  ABOUT: { label: "About you", hint: "Profile → About you" },
  CLASSES: { label: "Classes and timetable", hint: "Classes" },
  RESULTS: { label: "Results", hint: "Results" },
  TESTIMONIALS: { label: "Testimonials", hint: "Testimonials" },
  RESOURCES: { label: "Resources", hint: "Resources" },
  POSTS: { label: "News and posts", hint: "Posts" },
  VIDEOS: { label: "Videos", hint: "Videos" },
  GALLERY: { label: "Gallery", hint: "Gallery" },
  LOCATIONS: { label: "Where classes meet", hint: "Classes → Venues" },
  FAQ: { label: "Questions", hint: "FAQ" },
  CONTACT: { label: "Contact", hint: "Contact" },
};

/** Drag to reorder, switch to hide. Empty sections hide themselves on the site anyway. */
export function SectionsEditor({ siteId, order, enabled, empty }: { siteId: string; order: SectionKey[]; enabled: SectionKey[]; empty: SectionKey[] }) {
  const [state, setState] = useState({ order, enabled: new Set(enabled) });
  const [saved, setSaved] = useState({ order, enabled: new Set(enabled) });
  const [status, setStatus] = useState<SaveStatus>(null);
  const [pending, startTransition] = useTransition();
  const dirty = state.order.join() !== saved.order.join() || [...state.enabled].sort().join() !== [...saved.enabled].sort().join();

  const movable = state.order.filter((k) => k !== "HERO").map((k) => ({ id: k }));
  const save = () =>
    startTransition(async () => {
      setStatus(null);
      const result = await saveSections(siteId, { order: state.order, enabled: [...state.enabled] });
      if (result.ok) {
        setSaved({ order: state.order, enabled: new Set(state.enabled) });
        setStatus({ kind: "ok", message: result.message ?? "Saved." });
      } else setStatus({ kind: "error", message: result.error });
    });

  const row = (key: SectionKey, handle: React.ReactNode) => {
    const on = state.enabled.has(key);
    return (
      <div className="flex items-center gap-3 px-2 py-2.5 sm:px-3">
        {handle}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{SECTION_LABEL[key].label}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            {empty.includes(key) ? (
              <>
                <EyeOffIcon className="size-3" aria-hidden /> Nothing to show yet: hidden until you add content
              </>
            ) : (
              <>Edit in {SECTION_LABEL[key].hint}</>
            )}
          </p>
        </div>
        <Switch
          checked={on}
          aria-label={`Show ${SECTION_LABEL[key].label}`}
          onCheckedChange={(v) =>
            setState((s) => {
              const next = new Set(s.enabled);
              if (v) next.add(key);
              else next.delete(key);
              return { ...s, enabled: next };
            })
          }
        />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border">{row("HERO", <span className="size-8 shrink-0" />)}</div>
      <SortableList items={movable} label="Sections" onReorder={(ids) => setState((s) => ({ ...s, order: ["HERO", ...(ids as SectionKey[])] }))} renderItem={(item, handle) => row(item.id as SectionKey, handle)} />
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background/95 py-3 backdrop-blur">
        <Button type="button" onClick={save} disabled={pending || !dirty}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <FormStatus status={status} dirty={dirty} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- SEO

export type SeoValues = z.input<typeof seoSchema>;
export type SeoDefaults = Partial<Record<(typeof LOCALES)[number], { title: string; description: string; url: string }>>;

export function SeoEditor({ siteId, values, defaults }: { siteId: string; values: SeoValues; defaults: SeoDefaults }) {
  const api = useEditorForm(seoSchema, values, (v) => saveSeo(siteId, v));
  return (
    <EditorForm api={api}>
      <Card>
        <CardHeader>
          <CardTitle>Google listing</CardTitle>
          <CardDescription>Leave these empty and your site writes them from your subjects, levels and town, which is usually best.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <LocalizedField name="seoTitle" label="Title" maxLength={70} hint="About 50–60 characters. Put your subject and town first." />
          <LocalizedField name="seoDescription" label="Description" multiline rows={3} maxLength={160} hint="One or two sentences, up to 160 characters." />
        </CardContent>
      </Card>
      <GooglePreview defaults={defaults} />
    </EditorForm>
  );
}

function GooglePreview({ defaults }: { defaults: SeoDefaults }) {
  const { locales } = useSiteLocales();
  const title = useWatch({ name: "seoTitle" }) as Record<string, string> | undefined;
  const description = useWatch({ name: "seoDescription" }) as Record<string, string> | undefined;
  return (
    <Card>
      <CardHeader>
        <CardTitle>How it may look on Google</CardTitle>
        <CardDescription>Google sometimes rewrites titles and descriptions; this is the text your site gives it.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {locales.map((l) => {
          const d = defaults[l];
          if (!d) return null;
          const t = title?.[l]?.trim() || d.title;
          const desc = description?.[l]?.trim() || d.description;
          return (
            <div key={l} lang={LOCALE_LABELS[l].htmlLang} className="max-w-[600px] rounded-lg border bg-white p-4 font-[arial,sans-serif] text-[#202124]">
              {locales.length > 1 ? <p className="mb-2 font-sans text-xs text-muted-foreground">{LOCALE_LABELS[l].english}</p> : null}
              <p className="truncate text-sm text-[#4d5156]">{d.url.replace(/^https?:\/\//, "")}</p>
              <p className="mt-1 line-clamp-1 text-xl leading-snug text-[#1a0dab]">{t.length > 60 ? `${t.slice(0, 59)}…` : t}</p>
              <p className="mt-1 line-clamp-2 text-sm leading-normal text-[#4d5156]">{desc.length > 158 ? `${desc.slice(0, 157)}…` : desc}</p>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
