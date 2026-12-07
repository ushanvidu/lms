"use client";

import { createContext, useContext, useId, useState, type ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { CopyIcon } from "lucide-react";
import { LOCALE_LABELS, type Locale } from "@/lib/i18n/locales";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CharCount } from "@/components/dashboard/form/fields";
import { errorAt } from "@/components/dashboard/form/editor-form";
import { cn } from "@/lib/utils";

/**
 * A text in each of the site's languages: one tab per language, the main language first and
 * required (D11). Other tabs can start from the main-language text with "Copy from English".
 * Empty tabs fall back to the main language on the site.
 */

type SiteLocales = { locales: readonly Locale[]; defaultLocale: Locale };

const LocalesContext = createContext<SiteLocales>({ locales: ["en"], defaultLocale: "en" });

export function SiteLocalesProvider({ locales, defaultLocale, children }: SiteLocales & { children: ReactNode }) {
  const ordered = [defaultLocale, ...locales.filter((l) => l !== defaultLocale)];
  return <LocalesContext.Provider value={{ locales: ordered, defaultLocale }}>{children}</LocalesContext.Provider>;
}

export const useSiteLocales = () => useContext(LocalesContext);

export function LocalizedField({
  name,
  label,
  hint,
  required = false,
  multiline = false,
  rows,
  maxLength,
  placeholder,
  className,
}: {
  /** Path to a { en, si, ta } value. */
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  className?: string;
}) {
  const { locales, defaultLocale } = useSiteLocales();
  const { register, setValue, getValues, formState } = useFormContext();
  const values = useWatch({ name }) as Partial<Record<Locale, string>> | undefined;
  const [active, setActive] = useState<Locale>(defaultLocale);
  const baseId = useId();
  const errorFor = (l: Locale) => errorAt(formState.errors, `${name}.${l}`);
  const current = locales.includes(active) ? active : defaultLocale;
  const error = errorFor(current) ?? errorAt(formState.errors, name);
  const inputId = `${baseId}-${current}`;
  const multi = locales.length > 1;

  const copyFromDefault = () => {
    const source = getValues(`${name}.${defaultLocale}`);
    setValue(`${name}.${current}`, typeof source === "string" ? source : "", { shouldDirty: true, shouldValidate: true });
  };

  const field = register(`${name}.${current}`);
  const common = {
    id: inputId,
    lang: LOCALE_LABELS[current].htmlLang,
    "aria-invalid": Boolean(error),
    placeholder: current === defaultLocale ? placeholder : values?.[defaultLocale] || placeholder,
    ...field,
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <Label htmlFor={inputId}>
          {label}
          {required ? <span className="text-destructive" aria-hidden>*</span> : null}
        </Label>
        {maxLength ? <CharCount name={`${name}.${current}`} max={maxLength} /> : null}
      </div>
      {multi ? (
        <div role="tablist" aria-label={`Language for ${typeof label === "string" ? label : "this field"}`} className="flex flex-wrap items-center gap-1">
          {locales.map((l) => {
            const filled = Boolean(values?.[l]?.trim());
            const bad = Boolean(errorFor(l));
            return (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={l === current}
                onClick={() => setActive(l)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  l === current ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-accent",
                  bad && l !== current && "border-destructive text-destructive",
                )}
              >
                <span lang={LOCALE_LABELS[l].htmlLang}>{LOCALE_LABELS[l].native}</span>
                <span aria-hidden className={cn("size-1.5 rounded-full", bad ? "bg-destructive" : filled ? "bg-success" : "bg-muted-foreground/30")} />
                <span className="sr-only">{bad ? "(has an error)" : filled ? "(filled in)" : "(empty)"}</span>
              </button>
            );
          })}
          {current !== defaultLocale ? (
            <Button type="button" variant="ghost" size="sm" className="ml-auto h-7 text-xs" onClick={copyFromDefault} disabled={!values?.[defaultLocale]?.trim()}>
              <CopyIcon aria-hidden /> Copy from {LOCALE_LABELS[defaultLocale].english}
            </Button>
          ) : null}
        </div>
      ) : null}
      {multiline ? <Textarea rows={rows ?? 4} {...common} key={current} /> : <Input {...common} key={current} />}
      {hint && !error ? <p className="text-xs text-muted-foreground">{hint}{multi && current !== defaultLocale ? " Leave empty to show the " + LOCALE_LABELS[defaultLocale].english + " text." : ""}</p> : null}
      {!hint && multi && current !== defaultLocale && !error ? (
        <p className="text-xs text-muted-foreground">Leave empty to show the {LOCALE_LABELS[defaultLocale].english} text.</p>
      ) : null}
      {error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
