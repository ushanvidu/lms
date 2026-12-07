"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { Checkbox, Switch } from "@/components/ui/switch";
import { useFieldError } from "@/components/dashboard/form/editor-form";
import { cn } from "@/lib/utils";

/**
 * Form fields bound to the surrounding EditorForm by dotted name. Each one renders its label,
 * an optional hint and its error, and wires aria-invalid / aria-describedby.
 */

type ShellProps = { label: ReactNode; hint?: ReactNode; error?: string; htmlFor?: string; className?: string; children: ReactNode; aside?: ReactNode };

export function FieldShell({ label, hint, error, htmlFor, className, children, aside }: ShellProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-end justify-between gap-2">
        <Label htmlFor={htmlFor}>{label}</Label>
        {aside}
      </div>
      {children}
      {hint && !error ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function CharCount({ name, max }: { name: string; max: number }) {
  const value = useWatch({ name });
  const length = typeof value === "string" ? [...value].length : 0;
  return <span className={cn("text-xs tabular-nums", length > max ? "font-medium text-destructive" : "text-muted-foreground")}>{length}/{max}</span>;
}

type TextFieldProps = { name: string; label: ReactNode; hint?: ReactNode; className?: string; maxLength?: number } & Omit<ComponentProps<"input">, "name" | "className">;

export function TextField({ name, label, hint, className, maxLength, ...input }: TextFieldProps) {
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={id} className={className} aside={maxLength ? <CharCount name={name} max={maxLength} /> : null}>
      <Input id={id} aria-invalid={Boolean(error)} {...input} {...register(name)} />
    </FieldShell>
  );
}

type TextareaFieldProps = { name: string; label: ReactNode; hint?: ReactNode; className?: string; maxLength?: number } & Omit<ComponentProps<"textarea">, "name" | "className">;

export function TextareaField({ name, label, hint, className, maxLength, ...textarea }: TextareaFieldProps) {
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={id} className={className} aside={maxLength ? <CharCount name={name} max={maxLength} /> : null}>
      <Textarea id={id} aria-invalid={Boolean(error)} {...textarea} {...register(name)} />
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  hint,
  options,
  className,
  placeholder,
  numeric = false,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  options: readonly { value: string; label: string }[];
  className?: string;
  placeholder?: string;
  /** Store the value as a number (e.g. weekday 0–6). */
  numeric?: boolean;
}) {
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={id} className={className}>
      <NativeSelect id={id} aria-invalid={Boolean(error)} {...register(name, numeric ? { setValueAs: (v: string) => Number(v) } : undefined)}>
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect>
    </FieldShell>
  );
}

/** A boolean as a switch, with its label to the right (settings style). */
export function SwitchField({ name, label, hint, className }: { name: string; label: ReactNode; hint?: ReactNode; className?: string }) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <Controller name={name} render={({ field }) => <Switch id={id} checked={Boolean(field.value)} onCheckedChange={field.onChange} onBlur={field.onBlur} aria-invalid={Boolean(error)} className="mt-0.5" />} />
      <div className="space-y-1">
        <Label htmlFor={id}>{label}</Label>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}

/** A boolean as a checkbox (consent confirmations). */
export function CheckboxField({ name, label, hint, className }: { name: string; label: ReactNode; hint?: ReactNode; className?: string }) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <Controller name={name} render={({ field }) => <Checkbox id={id} checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} aria-invalid={Boolean(error)} className="mt-0.5" />} />
      <div className="space-y-1">
        <Label htmlFor={id} className="leading-snug">
          {label}
        </Label>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}

/** Pick any number of values from a short list (levels, languages). Stores a string[]. */
export function ChoiceChips({ name, label, hint, options, className }: { name: string; label: ReactNode; hint?: ReactNode; options: readonly { value: string; label: string }[]; className?: string }) {
  const error = useFieldError(name);
  return (
    <fieldset className={cn("space-y-2", className)}>
      <legend className="text-sm font-medium">{label}</legend>
      <Controller
        name={name}
        render={({ field }) => {
          const selected: string[] = Array.isArray(field.value) ? field.value : [];
          return (
            <div className="flex flex-wrap gap-2">
              {options.map((o) => {
                const on = selected.includes(o.value);
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => field.onChange(on ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent",
                    )}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          );
        }}
      />
      {hint && !error ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
    </fieldset>
  );
}
