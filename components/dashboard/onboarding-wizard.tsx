"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useForm, useFormContext, useWatch, FormProvider, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, Loader2Icon, PlusIcon, XIcon } from "lucide-react";
import { checkSlug, createSite, setPortrait } from "@/lib/actions/onboarding";
import { publishSiteNow } from "@/lib/actions/site";
import { COPY } from "@/lib/i18n/copy";
import { LOCALE_LABELS, LOCALES } from "@/lib/i18n/locales";
import { CLASS_LEVELS } from "@/lib/content/levels";
import { SUBJECT_PRESETS } from "@/lib/content/subjects";
import { PRESETS } from "@/lib/theme/presets";
import { THEME_ID_BY_ENUM } from "@/lib/theme/tokens";
import { slugify } from "@/lib/dashboard/slug";
import { DISTRICTS, onboardingSchema, type OnboardingInput } from "@/lib/validation/dashboard";
import { PLANS } from "@/lib/plans";
import { emptyLocalized } from "@/lib/dashboard/form-values";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { ChoiceChips, SelectField, TextField } from "@/components/dashboard/form/fields";
import { LocalizedField, SiteLocalesProvider } from "@/components/dashboard/form/localized-field";
import { errorAt } from "@/components/dashboard/form/editor-form";
import { ImageField } from "@/components/dashboard/form/image-field";
import { cn } from "@/lib/utils";

/**
 * New site in about five minutes: eight answers on five short steps, then the site is created as
 * a draft with a generated headline, the portrait is added, and it can be published at once.
 */

type Step = { title: string; description: string; fields: FieldPath<OnboardingInput>[] };

const STEPS: Step[] = [
  { title: "Your name and address", description: "How parents will find and remember you.", fields: ["defaultLocale", "enabledLocales", "name", "slug"] },
  { title: "What you teach", description: "Pick your subjects and the levels you teach.", fields: ["subjects", "levels"] },
  { title: "Where you teach", description: "Your town appears in your Google title, e.g. “Maths classes in Matara”.", fields: ["town", "district"] },
  { title: "Your look", description: "You can change colours and fonts any time. Pro adds two more styles.", fields: ["preset", "colorway"] },
  { title: "WhatsApp", description: "The main button on your site opens a WhatsApp chat with you.", fields: ["whatsapp"] },
];

const DEFAULTS: OnboardingInput = {
  slug: "",
  defaultLocale: "en",
  enabledLocales: ["en"],
  name: emptyLocalized(),
  subjects: [],
  levels: [],
  town: emptyLocalized(),
  district: "",
  preset: "SCHOLAR",
  colorway: PRESETS.scholar.colorways[0].id,
  whatsapp: "",
};

export function OnboardingWizard({ platformDomain, protocol }: { platformDomain: string; protocol: "http" | "https" }) {
  const form = useForm<OnboardingInput, unknown, OnboardingInput>({
    resolver: zodResolver<OnboardingInput, unknown, unknown>(onboardingSchema, undefined, { raw: true }),
    defaultValues: DEFAULTS,
    mode: "onTouched",
  });
  const [step, setStep] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [siteId, setSiteId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [defaultLocale, enabledLocales] = useWatch({ control: form.control, name: ["defaultLocale", "enabledLocales"] });
  const locales = LOCALES.filter((l) => enabledLocales.includes(l) || l === defaultLocale);

  const next = async () => {
    setProblem(null);
    if (!(await form.trigger(STEPS[step].fields, { shouldFocus: true }))) return;
    if (step === 0) {
      const check = await checkSlug(form.getValues("slug"));
      if (!check.available) return form.setError("slug", { message: check.message }, { shouldFocus: true });
    }
    if (step < STEPS.length - 1) return setStep(step + 1);
    startTransition(async () => {
      const result = await createSite(form.getValues());
      if (!result.ok) {
        for (const [path, message] of Object.entries(result.fieldErrors ?? {})) form.setError(path as FieldPath<OnboardingInput>, { message });
        const first = STEPS.findIndex((s) => s.fields.some((f) => Object.keys(result.fieldErrors ?? {}).some((p) => p.startsWith(f))));
        if (first >= 0) setStep(first);
        setProblem(result.error);
        return;
      }
      setSiteId(result.id ?? null);
    });
  };

  if (siteId) return <AfterCreate siteId={siteId} url={`${protocol}://${form.getValues("slug")}.${platformDomain}`} />;

  const current = STEPS[step];
  return (
    <FormProvider {...form}>
      <SiteLocalesProvider locales={locales} defaultLocale={defaultLocale}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void next();
          }}
          noValidate
        >
          <Card>
            <CardHeader>
              <p className="text-xs font-medium text-muted-foreground">
                Step {step + 1} of {STEPS.length}
              </p>
              <div className="flex gap-1" aria-hidden>
                {STEPS.map((_, i) => (
                  <span key={i} className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
                ))}
              </div>
              <CardTitle className="pt-2 text-xl">{current.title}</CardTitle>
              <CardDescription>{current.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {step === 0 ? <NameStep platformDomain={platformDomain} /> : null}
              {step === 1 ? <SubjectsStep /> : null}
              {step === 2 ? (
                <>
                  <LocalizedField name="town" label="Town" required maxLength={60} placeholder="Matara" />
                  <SelectField name="district" label="District" placeholder="Choose…" options={DISTRICTS.map((d) => ({ value: d, label: d }))} />
                </>
              ) : null}
              {step === 3 ? <LookStep /> : null}
              {step === 4 ? <TextField name="whatsapp" label="WhatsApp number" inputMode="tel" autoComplete="tel" placeholder="077 123 4567" hint="Parents tap one button to message you. We never show it anywhere else." /> : null}
              {problem ? (
                <p role="alert" className="text-sm text-destructive">
                  {problem}
                </p>
              ) : null}
            </CardContent>
            <CardFooter className="justify-between">
              {step > 0 ? (
                <Button type="button" variant="ghost" onClick={() => setStep(step - 1)} disabled={pending}>
                  <ArrowLeftIcon aria-hidden /> Back
                </Button>
              ) : (
                <Button asChild variant="ghost">
                  <Link href="/">Cancel</Link>
                </Button>
              )}
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                {step === STEPS.length - 1 ? (pending ? "Creating your site…" : "Create my site") : "Next"}
                {step < STEPS.length - 1 ? <ArrowRightIcon aria-hidden /> : null}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </SiteLocalesProvider>
    </FormProvider>
  );
}

function NameStep({ platformDomain }: { platformDomain: string }) {
  const form = useFormCtx();
  const [defaultLocale, name, slug] = useWatch({ control: form.control, name: ["defaultLocale", "name", "slug"] });
  const [touchedSlug, setTouchedSlug] = useState(Boolean(slug));
  const [check, setCheck] = useState<{ slug: string; available: boolean; message: string } | null>(null);
  const error = errorAt(form.formState.errors, "slug");

  // Suggest an address from the English name until the teacher edits it.
  useEffect(() => {
    if (touchedSlug) return;
    const suggestion = slugify(name.en ?? "", 40);
    if (suggestion) form.setValue("slug", suggestion);
  }, [name.en, touchedSlug, form]);

  // Check availability shortly after typing stops.
  useEffect(() => {
    if (slug.length < 3) return;
    const timer = setTimeout(async () => setCheck({ slug, ...(await checkSlug(slug)) }), 400);
    return () => clearTimeout(timer);
  }, [slug]);

  const options = LOCALES.map((l) => ({ value: l, label: `${LOCALE_LABELS[l].native}${l === "en" ? "" : ` (${LOCALE_LABELS[l].english})`}` }));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="defaultLocale" label="Main language of your site" options={options} />
        <ChoiceChips name="enabledLocales" label="Also show in" options={options} />
      </div>
      <LocalizedField name="name" label="Your name" required maxLength={80} placeholder={defaultLocale === "en" ? "Kavindu Jayasinghe" : undefined} />
      {defaultLocale !== "en" && !name.en ? <p className="text-xs text-muted-foreground">Tip: add your name in English too, so we can suggest a web address.</p> : null}
      <div className="space-y-2">
        <Label htmlFor="slug">Web address</Label>
        <div className="flex items-center overflow-hidden rounded-md border focus-within:ring-[3px] focus-within:ring-ring/50">
          <Input
            id="slug"
            className="rounded-none border-0 shadow-none focus-visible:ring-0"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            {...form.register("slug", { onChange: () => setTouchedSlug(true) })}
          />
          <span className="shrink-0 bg-muted px-3 py-2 text-sm text-muted-foreground">.{platformDomain}</span>
        </div>
        {error ? (
          <p className="text-xs font-medium text-destructive">{error}</p>
        ) : check && check.slug === slug ? (
          <p className={cn("flex items-center gap-1 text-xs", check.available ? "text-success" : "text-destructive")}>
            {check.available ? <CheckIcon className="size-3.5" aria-hidden /> : <XIcon className="size-3.5" aria-hidden />} {check.message}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">Lowercase letters, numbers and hyphens. You can connect your own domain later.</p>
        )}
      </div>
    </>
  );
}

function SubjectsStep() {
  const form = useFormCtx();
  const [subjects, defaultLocale] = useWatch({ control: form.control, name: ["subjects", "defaultLocale"] });
  const [custom, setCustom] = useState("");
  const error = errorAt(form.formState.errors, "subjects");
  const has = (en: string) => subjects.some((s) => s.en === en);
  const toggle = (name: { en: string; si: string; ta: string }) =>
    form.setValue("subjects", has(name.en) ? subjects.filter((s) => s.en !== name.en) : [...subjects, { ...name }], { shouldValidate: true, shouldDirty: true });
  const presetNames = new Set(SUBJECT_PRESETS.map((p) => p.name.en));
  const customOnes = subjects.filter((s) => !presetNames.has(s.en ?? ""));

  return (
    <>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Subjects</legend>
        <div className="flex flex-wrap gap-2">
          {SUBJECT_PRESETS.map((p) => {
            const on = has(p.name.en);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(p.name)}
                className={cn("rounded-full border px-3 py-1.5 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}
              >
                <span lang={LOCALE_LABELS[defaultLocale].htmlLang}>{p.name[defaultLocale]}</span>
              </button>
            );
          })}
          {customOnes.map((s, i) => (
            <button
              key={`custom-${i}`}
              type="button"
              aria-pressed
              onClick={() => form.setValue("subjects", subjects.filter((x) => x !== s), { shouldValidate: true })}
              className="flex items-center gap-1 rounded-full border border-primary bg-primary px-3 py-1.5 text-sm text-primary-foreground"
            >
              {s[defaultLocale]} <XIcon className="size-3.5" aria-label="Remove" />
            </button>
          ))}
        </div>
        <div className="flex gap-2 pt-1">
          <Input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Another subject" aria-label="Another subject" lang={LOCALE_LABELS[defaultLocale].htmlLang} className="max-w-xs" />
          <Button
            type="button"
            variant="outline"
            disabled={!custom.trim()}
            onClick={() => {
              const name = { ...emptyLocalized(), [defaultLocale]: custom.trim() };
              form.setValue("subjects", [...subjects, name], { shouldValidate: true, shouldDirty: true });
              setCustom("");
            }}
          >
            <PlusIcon aria-hidden /> Add
          </Button>
        </div>
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
      </fieldset>
      <ChoiceChips name="levels" label="Levels" options={CLASS_LEVELS.map((l) => ({ value: l, label: COPY[`level.${l}`].en }))} />
    </>
  );
}

function LookStep() {
  const form = useFormCtx();
  const [preset, colorway] = useWatch({ control: form.control, name: ["preset", "colorway"] });
  return (
    <div role="radiogroup" aria-label="Style and colours" className="grid gap-3 sm:grid-cols-2">
      {PLANS.BASIC.themes.map((p) => {
        const theme = PRESETS[THEME_ID_BY_ENUM[p]];
        return (
          <div key={p} className={cn("space-y-2 rounded-lg border p-3", preset === p && "ring-2 ring-primary")}>
            <p className="text-sm font-medium">{theme.name}</p>
            <p className="text-xs text-muted-foreground">{theme.description}</p>
            <div className="flex flex-wrap gap-2">
              {theme.colorways.map((cw) => {
                const on = preset === p && colorway === cw.id;
                return (
                  <button
                    key={cw.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={`${theme.name}, ${cw.name}`}
                    onClick={() => {
                      form.setValue("preset", p, { shouldDirty: true });
                      form.setValue("colorway", cw.id, { shouldDirty: true });
                    }}
                    className={cn("flex h-12 w-16 items-end justify-end overflow-hidden rounded-md border p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", on && "ring-2 ring-primary ring-offset-2")}
                    style={{ background: `linear-gradient(135deg, ${cw.colors.bg} 50%, ${cw.colors.primary} 50%)` }}
                  >
                    <span className="size-4 rounded-full border border-white/60" style={{ background: cw.colors.accent }} />
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** After the site exists: portrait (optional), then publish. */
function AfterCreate({ siteId, url }: { siteId: string; url: string }) {
  const photoForm = useForm<{ portraitAssetId: string | null }>({ defaultValues: { portraitAssetId: null } });
  const portrait = useWatch({ control: photoForm.control, name: "portraitAssetId" });
  const [stage, setStage] = useState<"photo" | "publish" | "done">("photo");
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (stage === "photo") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Add your photo</CardTitle>
          <CardDescription>Sites with a real photo of the teacher get far more enquiries. You can add it later too.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormProvider {...photoForm}>
            <ImageField siteId={siteId} name="portraitAssetId" use="portrait" label="Your photo" />
          </FormProvider>
          {problem ? <p className="mt-3 text-sm text-destructive">{problem}</p> : null}
        </CardContent>
        <CardFooter className="justify-between">
          <Button type="button" variant="ghost" onClick={() => setStage("publish")}>
            Skip for now
          </Button>
          <Button
            type="button"
            disabled={!portrait || pending}
            onClick={() =>
              startTransition(async () => {
                setProblem(null);
                const result = await setPortrait(siteId, portrait);
                if (result.ok) setStage("publish");
                else setProblem(result.error);
              })
            }
          >
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null} Continue
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{stage === "done" ? "Your site is live!" : "Your site is ready"}</CardTitle>
        <CardDescription>
          {stage === "done" ? (
            <>
              Share{" "}
              <a href={url} target="_blank" rel="noopener" className="font-medium text-foreground underline underline-offset-4">
                {url.replace(/^https?:\/\//, "")}
              </a>{" "}
              with your students. Add your classes next so parents can see your timetable.
            </>
          ) : (
            "Check it in the preview, add your classes, and publish when you are happy. Or publish now and keep editing."
          )}
        </CardDescription>
      </CardHeader>
      {problem ? <CardContent className="text-sm text-destructive">{problem}</CardContent> : null}
      <CardFooter className="flex-wrap justify-end gap-2">
        <Button asChild variant={stage === "done" ? "default" : "outline"}>
          <Link href={`/sites/${siteId}${stage === "done" ? "/classes" : ""}`}>{stage === "done" ? "Add classes" : "Open the editor"}</Link>
        </Button>
        {stage === "publish" ? (
          <Button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setProblem(null);
                const result = await publishSiteNow(siteId);
                if (result.ok) setStage("done");
                else setProblem(result.error);
              })
            }
          >
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null} Publish now
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  );
}

function useFormCtx() {
  return useFormContext<OnboardingInput, unknown, OnboardingInput>();
}
