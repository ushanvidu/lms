"use client";

import { useMemo } from "react";
import { useFieldArray } from "react-hook-form";
import { PlusIcon, Trash2Icon } from "lucide-react";
import type { z } from "zod";
import { saveAbout, saveHero, saveStats } from "@/lib/actions/settings";
import { aboutSchema, heroSchema, statsSchema } from "@/lib/validation/dashboard";
import { emptyLocalized } from "@/lib/dashboard/form-values";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EditorForm, useEditorForm } from "@/components/dashboard/form/editor-form";
import { SelectField, TextField } from "@/components/dashboard/form/fields";
import { ImageField } from "@/components/dashboard/form/image-field";
import { LocalizedField, useSiteLocales } from "@/components/dashboard/form/localized-field";

export type HeroValues = z.input<ReturnType<typeof heroSchema>>;
export type AboutValues = z.input<ReturnType<typeof aboutSchema>>;
export type StatsValues = z.input<ReturnType<typeof statsSchema>>;

export function HeroEditor({ siteId, values, portraitUrl }: { siteId: string; values: HeroValues; portraitUrl: string | null }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => heroSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveHero(siteId, v));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top of your page</CardTitle>
        <CardDescription>The first thing parents see. Put *stars* around words to highlight them, e.g. “Score an *A* in Combined Maths”.</CardDescription>
      </CardHeader>
      <CardContent>
        <EditorForm api={api}>
          <LocalizedField name="name" label="Your name" required maxLength={80} />
          <LocalizedField name="headline" label="Headline" required multiline rows={2} maxLength={160} />
          <LocalizedField name="heroBadge" label="Badge (optional)" maxLength={80} placeholder="Now enrolling · 2027 A/L" />
          <ImageField siteId={siteId} name="portraitAssetId" use="portrait" label="Your photo" initialUrl={portraitUrl} hint="A friendly, well-lit photo of you. It is cropped to a 4:5 portrait." />
        </EditorForm>
      </CardContent>
    </Card>
  );
}

export function AboutEditor({ siteId, values }: { siteId: string; values: AboutValues }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => aboutSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveAbout(siteId, v));
  const qualifications = useFieldArray({ control: api.form.control, name: "qualifications" });
  const points = useFieldArray({ control: api.form.control, name: "methodPoints" });
  return (
    <Card>
      <CardHeader>
        <CardTitle>About you</CardTitle>
        <CardDescription>Your story, qualifications and how you teach.</CardDescription>
      </CardHeader>
      <CardContent>
        <EditorForm api={api}>
          <LocalizedField name="bio" label="About you" multiline rows={6} maxLength={2000} />
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Qualifications</legend>
            {qualifications.fields.map((f, i) => (
              <div key={f.id} className="flex items-start gap-2">
                <LocalizedField name={`qualifications.${i}`} label={`Qualification ${i + 1}`} required maxLength={160} className="flex-1" />
                <Button type="button" size="icon" variant="ghost" className="mt-6" aria-label={`Remove qualification ${i + 1}`} onClick={() => qualifications.remove(i)}>
                  <Trash2Icon aria-hidden />
                </Button>
              </div>
            ))}
            {qualifications.fields.length < 10 ? (
              <Button type="button" size="sm" variant="outline" onClick={() => qualifications.append(emptyLocalized())}>
                <PlusIcon aria-hidden /> Add qualification
              </Button>
            ) : null}
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">How I teach</legend>
            {points.fields.map((f, i) => (
              <div key={f.id} className="space-y-3 rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Point {i + 1}</p>
                  <Button type="button" size="icon" variant="ghost" aria-label={`Remove point ${i + 1}`} onClick={() => points.remove(i)}>
                    <Trash2Icon aria-hidden />
                  </Button>
                </div>
                <LocalizedField name={`methodPoints.${i}.title`} label="Title" required maxLength={80} />
                <LocalizedField name={`methodPoints.${i}.body`} label="One sentence" multiline rows={2} maxLength={300} />
              </div>
            ))}
            {points.fields.length < 6 ? (
              <Button type="button" size="sm" variant="outline" onClick={() => points.append({ title: emptyLocalized(), body: emptyLocalized() })}>
                <PlusIcon aria-hidden /> Add point
              </Button>
            ) : null}
          </fieldset>
          <TextField name="introVideo" label="Intro video (optional)" placeholder="https://youtu.be/…" hint="A YouTube link. It plays only when a visitor taps it, so it doesn't slow your page." inputMode="url" />
        </EditorForm>
      </CardContent>
    </Card>
  );
}

export function StatsEditor({ siteId, values }: { siteId: string; values: StatsValues }) {
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => statsSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => saveStats(siteId, v));
  const stats = useFieldArray({ control: api.form.control, name: "stats" });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Results counters</CardTitle>
        <CardDescription>Real numbers only, e.g. “120+ A passes” or “15 years teaching”. They appear under the top of your page.</CardDescription>
      </CardHeader>
      <CardContent>
        <EditorForm api={api}>
          {stats.fields.map((f, i) => (
            <div key={f.id} className="space-y-3 rounded-lg border p-3">
              <div className="flex items-end gap-2">
                <TextField name={`stats.${i}.value`} label="Number" inputMode="numeric" className="w-32" />
                <SelectField
                  name={`stats.${i}.suffix`}
                  label="After it"
                  className="w-24"
                  options={[
                    { value: "", label: "—" },
                    { value: "+", label: "+" },
                    { value: "%", label: "%" },
                  ]}
                />
                <Button type="button" size="icon" variant="ghost" className="ml-auto" aria-label={`Remove counter ${i + 1}`} onClick={() => stats.remove(i)}>
                  <Trash2Icon aria-hidden />
                </Button>
              </div>
              <LocalizedField name={`stats.${i}.label`} label="Label" required maxLength={40} placeholder="A passes in 2025" />
            </div>
          ))}
          {stats.fields.length < 6 ? (
            <Button type="button" size="sm" variant="outline" onClick={() => stats.append({ value: "", suffix: "", label: emptyLocalized() })}>
              <PlusIcon aria-hidden /> Add counter
            </Button>
          ) : null}
        </EditorForm>
      </CardContent>
    </Card>
  );
}
