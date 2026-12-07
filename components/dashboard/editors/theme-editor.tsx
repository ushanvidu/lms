"use client";

import type { ReactNode } from "react";
import { useWatch, useFormContext } from "react-hook-form";
import { AlertTriangleIcon, CheckIcon } from "lucide-react";
import type { z } from "zod";
import { saveTheme } from "@/lib/actions/settings";
import { themeSchema, THEME_PRESET_ENUMS } from "@/lib/validation/dashboard";
import { PRESETS } from "@/lib/theme/presets";
import { FONT_PAIRS } from "@/lib/theme/font-pairs";
import { resolveTheme } from "@/lib/theme/resolve";
import { THEME_ID_BY_ENUM, type FontPairId } from "@/lib/theme/tokens";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { EditorForm, useEditorForm, useFieldError } from "@/components/dashboard/form/editor-form";
import { cn } from "@/lib/utils";

export type ThemeValues = z.input<typeof themeSchema>;
type PresetEnum = (typeof THEME_PRESET_ENUMS)[number];

/**
 * Theme picker: preset × colourway × font pair (D16). A custom colourway is derived from the
 * teacher's main colour. Colours are always made readable on the site (D17); the warnings below
 * say when and how a chosen colour was adjusted.
 */
export function ThemeEditor({ siteId, values, allowed, lockedNote }: { siteId: string; values: ThemeValues; allowed: readonly PresetEnum[]; lockedNote?: ReactNode }) {
  const api = useEditorForm(themeSchema, values, (v) => saveTheme(siteId, v));
  return (
    <EditorForm api={api}>
      <PresetPicker allowed={allowed} lockedNote={lockedNote} />
      <ColorPicker />
      <FontPicker />
      <ThemeCheck />
    </EditorForm>
  );
}

function PresetPicker({ allowed, lockedNote }: { allowed: readonly PresetEnum[]; lockedNote?: ReactNode }) {
  const { setValue } = useFormContext<ThemeValues>();
  const preset = useWatch<ThemeValues, "preset">({ name: "preset" });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Style</CardTitle>
      </CardHeader>
      <CardContent>
        <div role="radiogroup" aria-label="Style" className="grid gap-3 sm:grid-cols-2">
          {THEME_PRESET_ENUMS.map((p) => {
            const t = PRESETS[THEME_ID_BY_ENUM[p]];
            const c = t.colorways[0].colors;
            const on = preset === p;
            const locked = !allowed.includes(p);
            return (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={on}
                aria-disabled={locked || undefined}
                disabled={locked && !on}
                onClick={() => {
                  if (locked) return;
                  setValue("preset", p, { shouldDirty: true });
                  setValue("colorway", PRESETS[THEME_ID_BY_ENUM[p]].colorways[0].id, { shouldDirty: true });
                  setValue("fontPair", PRESETS[THEME_ID_BY_ENUM[p]].defaultFontPair, { shouldDirty: true });
                }}
                className={cn("overflow-hidden rounded-lg border text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60", on && "ring-2 ring-primary")}
              >
                <div className="flex h-16 items-end gap-2 p-3" style={{ background: c.bg, color: c.text }}>
                  <span className="text-lg font-semibold">Aa</span>
                  <span className="ml-auto rounded-md px-2 py-1 text-xs font-medium" style={{ background: c.accent, color: c.onAccent }}>
                    Enrol
                  </span>
                </div>
                <div className="flex items-start gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.description}</p>
                  </div>
                  {locked ? <Badge variant="warning">Pro</Badge> : on ? <CheckIcon className="size-4 text-primary" aria-hidden /> : null}
                </div>
              </button>
            );
          })}
        </div>
        {lockedNote && allowed.length < THEME_PRESET_ENUMS.length ? <div className="mt-4">{lockedNote}</div> : null}
      </CardContent>
    </Card>
  );
}

function Swatch({ colors, label, on, onClick }: { colors: string[]; label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={cn("flex items-center gap-2 rounded-lg border p-2 pr-3 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", on && "ring-2 ring-primary")}
    >
      <span className="flex overflow-hidden rounded-md border">
        {colors.map((c, i) => (
          <span key={i} className="block size-6" style={{ background: c }} />
        ))}
      </span>
      {label}
    </button>
  );
}

function ColorInput({ name, label, hint }: { name: "primary" | "accent"; label: string; hint: string }) {
  const { register, setValue } = useFormContext<ThemeValues>();
  const value = useWatch<ThemeValues, typeof name>({ name });
  const error = useFieldError(name);
  const valid = /^#[0-9a-fA-F]{6}$/.test(value ?? "");
  return (
    <div className="space-y-2">
      <Label htmlFor={`color-${name}`}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={valid ? value : "#1f3a5f"}
          onChange={(e) => setValue(name, e.target.value, { shouldDirty: true, shouldValidate: true })}
          className="h-9 w-12 cursor-pointer rounded-md border bg-transparent p-1"
        />
        <Input id={`color-${name}`} placeholder="#1f3a5f" className="w-32 font-mono" aria-invalid={Boolean(error)} {...register(name)} />
      </div>
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ColorPicker() {
  const { setValue } = useFormContext<ThemeValues>();
  const [preset, colorway, accent] = useWatch<ThemeValues, ["preset", "colorway", "accent"]>({ name: ["preset", "colorway", "accent"] });
  const theme = PRESETS[THEME_ID_BY_ENUM[preset as PresetEnum]];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Colours</CardTitle>
        <CardDescription>Pick a ready-made set, or use your own colours.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div role="radiogroup" aria-label="Colours" className="flex flex-wrap gap-2">
          {theme.colorways.map((cw) => (
            <Swatch key={cw.id} colors={[cw.colors.bg, cw.colors.primary, cw.colors.accent]} label={cw.name} on={colorway === cw.id} onClick={() => setValue("colorway", cw.id, { shouldDirty: true })} />
          ))}
          <Swatch colors={["#ffffff", "#888888", "#cccccc"]} label="My own colours" on={colorway === "custom"} onClick={() => setValue("colorway", "custom", { shouldDirty: true, shouldValidate: true })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {colorway === "custom" ? <ColorInput name="primary" label="Main colour" hint="Headings, tags and the footer band." /> : null}
          <div className="space-y-2">
            <ColorInput name="accent" label="Button colour (optional)" hint="The Enrol and WhatsApp buttons. Leave empty for the set's own." />
            {accent ? (
              <button type="button" className="text-xs underline" onClick={() => setValue("accent", "", { shouldDirty: true })}>
                Use the set&apos;s button colour
              </button>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function FontPicker() {
  const { setValue } = useFormContext<ThemeValues>();
  const fontPair = useWatch<ThemeValues, "fontPair">({ name: "fontPair" });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fonts</CardTitle>
        <CardDescription>Every pair includes Sinhala and Tamil letters.</CardDescription>
      </CardHeader>
      <CardContent>
        <div role="radiogroup" aria-label="Fonts" className="flex flex-wrap gap-2">
          {(Object.keys(FONT_PAIRS) as FontPairId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={fontPair === id}
              onClick={() => setValue("fontPair", id, { shouldDirty: true })}
              className={cn("rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", fontPair === id && "ring-2 ring-primary")}
            >
              {FONT_PAIRS[id].name}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/** Live D17 check: what the site will actually use, and any colour that had to be adjusted. */
function ThemeCheck() {
  const v = useWatch<ThemeValues>() as ThemeValues;
  const hex = (s: string | undefined) => (s && /^#[0-9a-fA-F]{6}$/.test(s) ? s : undefined);
  const theme = resolveTheme({ preset: THEME_ID_BY_ENUM[v.preset as PresetEnum], colorway: v.colorway, primary: hex(v.primary), accent: hex(v.accent), fontPair: v.fontPair });
  const c = theme.colors;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Check</CardTitle>
        <CardDescription>Your site keeps every text readable (WCAG AA). This is what visitors will see.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3 rounded-lg border p-4" style={{ background: c.bg, color: c.text }}>
          <p className="text-lg font-semibold">Combined Maths · 2027 A/L</p>
          <p className="text-sm" style={{ color: c.muted }}>
            Saturdays 8.00 am · Nugegoda
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md px-3 py-1.5 text-sm font-medium" style={{ background: c.accent, color: c.onAccent, outline: `1px solid ${c.accent}` }}>
              Enrol
            </span>
            <span className="rounded-md px-3 py-1.5 text-sm font-medium" style={{ background: c.primary, color: c.onPrimary }}>
              Theory
            </span>
          </div>
          <div className="rounded-md p-3 text-sm" style={{ background: c.inverse, color: c.onInverse }}>
            120+ A passes
          </div>
        </div>
        {theme.warnings.map((w) => (
          <Alert key={w.code} variant="warning">
            <AlertTriangleIcon aria-hidden />
            <AlertTitle>{w.code === "accent-visibility" ? "Low visibility" : "Colour adjusted"}</AlertTitle>
            <AlertDescription>
              {w.message}
              {"from" in w ? (
                <span className="mt-2 flex items-center gap-2">
                  <span className="size-4 rounded border" style={{ background: w.from }} aria-hidden /> {w.from} →
                  <span className="size-4 rounded border" style={{ background: w.to }} aria-hidden /> {w.to}
                </span>
              ) : null}
            </AlertDescription>
          </Alert>
        ))}
      </CardContent>
    </Card>
  );
}
