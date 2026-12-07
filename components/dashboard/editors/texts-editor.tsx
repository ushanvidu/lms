"use client";

import { useMemo, useState, useTransition } from "react";
import { SearchIcon } from "lucide-react";
import { COPY, COPY_KEYS, type CopyKey } from "@/lib/i18n/copy";
import { LOCALE_LABELS, type Locale } from "@/lib/i18n/locales";
import { saveCopy } from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormStatus, type SaveStatus } from "@/components/dashboard/form/editor-form";
import { useSiteLocales } from "@/components/dashboard/form/localized-field";

/**
 * Site texts (D18): every built-in word on the site (buttons, headings, labels) can be rewritten
 * per language. Keys contain dots, so this form keeps plain state instead of React Hook Form paths.
 */

type Overrides = Record<string, Partial<Record<Locale, string>>>;

const GROUP_LABEL: Record<string, string> = {
  nav: "Menu",
  header: "Header",
  lang: "Language menu",
  cta: "Buttons",
  hero: "Top of page",
  about: "About",
  classes: "Classes",
  class: "Class details",
  filter: "Class filters",
  timetable: "Timetable",
  day: "Days",
  time: "Times",
  results: "Results",
  result: "Result cards",
  testimonials: "Testimonials",
  testimonial: "Testimonial cards",
  resources: "Resources",
  resource: "Resource pages",
  posts: "News",
  post: "News pages",
  videos: "Videos",
  video: "Video cards",
  gallery: "Gallery",
  locations: "Locations",
  faq: "Questions",
  contact: "Contact",
  form: "Enquiry form",
  gate: "Download form (Pro)",
  whatsapp: "WhatsApp",
  view: "Links",
  footer: "Footer",
  demo: "Demo notice",
  level: "Levels",
  seo: "Google title and description",
};

export function TextsEditor({ siteId, values }: { siteId: string; values: Overrides }) {
  const { locales, defaultLocale } = useSiteLocales();
  const [state, setState] = useState<Overrides>(values);
  const [saved, setSaved] = useState<Overrides>(values);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SaveStatus>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(state) !== JSON.stringify(saved);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, CopyKey[]>();
    for (const key of COPY_KEYS) {
      const texts = [key, ...Object.values(COPY[key]), ...Object.values(state[key] ?? {})].join(" ").toLowerCase();
      if (q && !texts.includes(q)) continue;
      const group = key.split(".")[0];
      map.set(group, [...(map.get(group) ?? []), key]);
    }
    return [...map.entries()];
  }, [query, state]);

  const set = (key: CopyKey, locale: Locale, text: string) => setState((s) => ({ ...s, [key]: { ...s[key], [locale]: text } }));

  const save = () =>
    startTransition(async () => {
      setStatus(null);
      setErrors({});
      const result = await saveCopy(siteId, state);
      if (result.ok) {
        setSaved(state);
        setStatus({ kind: "ok", message: result.message ?? "Saved." });
      } else {
        setErrors(result.fieldErrors ?? {});
        setStatus({ kind: "error", message: result.error });
      }
    });

  const changed = Object.values(state).filter((v) => Object.values(v).some((t) => t?.trim())).length;

  return (
    <div className="space-y-4">
      <div className="relative">
        <SearchIcon className="absolute top-2.5 left-3 size-4 text-muted-foreground" aria-hidden />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search, e.g. Enrol" className="pl-9" aria-label="Search site texts" />
      </div>
      <p className="text-sm text-muted-foreground">
        {changed === 0 ? "You are using the built-in texts." : `${changed} text${changed === 1 ? "" : "s"} rewritten.`} Empty boxes use the built-in text. Words in {"{braces}"} are filled in automatically.
      </p>
      {groups.map(([group, keys]) => (
        <details key={group} open={Boolean(query)} className="rounded-lg border">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
            {GROUP_LABEL[group] ?? group} <span className="text-muted-foreground">({keys.length})</span>
          </summary>
          <ul className="divide-y border-t">
            {keys.map((key) => (
              <li key={key} className="space-y-2 px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  Built-in: <span lang={LOCALE_LABELS[defaultLocale].htmlLang}>“{COPY[key][defaultLocale]}”</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
                  {locales.map((l) => {
                    const error = errors[`${key}.${l}`];
                    return (
                      <label key={l} className="space-y-1">
                        <span className="text-xs font-medium">{LOCALE_LABELS[l].native}</span>
                        <Input
                          lang={LOCALE_LABELS[l].htmlLang}
                          value={state[key]?.[l] ?? ""}
                          placeholder={COPY[key][l]}
                          maxLength={200}
                          aria-invalid={Boolean(error)}
                          onChange={(e) => set(key, l, e.target.value)}
                        />
                        {error ? <span className="block text-xs text-destructive">{error}</span> : null}
                      </label>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </details>
      ))}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background/95 py-3 backdrop-blur">
        <Button type="button" onClick={save} disabled={pending || !dirty}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <FormStatus status={status} dirty={dirty} />
      </div>
    </div>
  );
}
