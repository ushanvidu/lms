"use client";

import { useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, useFormContext, type DefaultValues, type FieldErrors, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import type { z } from "zod";
import { CheckCircle2Icon, Loader2Icon } from "lucide-react";
import type { ActionResult } from "@/lib/dashboard/action-result";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * React Hook Form + a dashboard Server Action. The browser validates with the same zod schema
 * the action uses (raw mode: the action receives the form values, not the parsed output, and
 * parses them again). Field errors from the server land on the same inputs.
 */

export type SaveStatus = { kind: "ok" | "error"; message: string } | null;

export type EditorFormApi<T extends FieldValues> = {
  form: UseFormReturn<T, unknown, T>;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  status: SaveStatus;
};

export function useEditorForm<T extends FieldValues>(
  schema: z.ZodType<unknown, T>,
  defaultValues: T,
  save: (values: T) => Promise<ActionResult>,
  options: { onSaved?: (result: Extract<ActionResult, { ok: true }>, values: T) => void; resetAfterSave?: boolean } = {},
): EditorFormApi<T> {
  const form = useForm<T, unknown, T>({
    resolver: zodResolver<T, unknown, unknown>(schema, undefined, { raw: true }),
    defaultValues: defaultValues as DefaultValues<T>,
    mode: "onTouched",
  });
  const [status, setStatus] = useState<SaveStatus>(null);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setStatus(null);
      const result = await save(values);
      if (!result.ok) {
        for (const [path, message] of Object.entries(result.fieldErrors ?? {})) form.setError(path as Path<T>, { type: "server", message });
        setStatus({ kind: "error", message: result.error });
        return;
      }
      form.reset(options.resetAfterSave === false ? undefined : values);
      setStatus({ kind: "ok", message: result.message ?? "Saved." });
      options.onSaved?.(result, values);
    },
    () => setStatus({ kind: "error", message: "Please check the highlighted fields." }),
  );

  return { form, onSubmit, status };
}

/** The <form> + context + a sticky save bar. */
export function EditorForm<T extends FieldValues>({
  api,
  children,
  submitLabel = "Save",
  className,
  footer,
}: {
  api: EditorFormApi<T>;
  children: ReactNode;
  submitLabel?: string;
  className?: string;
  /** Extra buttons next to Save. */
  footer?: ReactNode;
}) {
  const { form, onSubmit, status } = api;
  const { isSubmitting, isDirty } = form.formState;
  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className={cn("space-y-6", className)}>
        {children}
        <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t bg-background/95 px-1 py-3 backdrop-blur">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {isSubmitting ? "Saving…" : submitLabel}
          </Button>
          {footer}
          <FormStatus status={status} dirty={isDirty} />
        </div>
      </form>
    </FormProvider>
  );
}

export function FormStatus({ status, dirty }: { status: SaveStatus; dirty?: boolean }) {
  if (status?.kind === "error") {
    return (
      <p role="alert" className="text-sm text-destructive">
        {status.message}
      </p>
    );
  }
  if (status?.kind === "ok" && !dirty) {
    return (
      <p role="status" className="flex items-center gap-1.5 text-sm text-success">
        <CheckCircle2Icon className="size-4" aria-hidden /> {status.message}
      </p>
    );
  }
  return dirty ? <p className="text-sm text-muted-foreground">Unsaved changes</p> : null;
}

/** The error message at a dotted path ("name.en", "schedule.0.end"). */
export function errorAt(errors: FieldErrors, path: string): string | undefined {
  let node: unknown = errors;
  for (const key of path.split(".")) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[key];
  }
  if (node && typeof node === "object") {
    const message = (node as { message?: unknown }).message;
    if (typeof message === "string") return message;
    // A list-level error (e.g. "Add at least one subject") sits on `root`.
    const root = (node as { root?: { message?: unknown } }).root?.message;
    if (typeof root === "string") return root;
  }
  return undefined;
}

export function useFieldError(path: string): string | undefined {
  const { formState } = useFormContext();
  return errorAt(formState.errors, path);
}
