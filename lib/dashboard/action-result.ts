import type { z } from "zod";

/**
 * What every dashboard Server Action returns. Field errors use React Hook Form paths
 * ("name.en", "schedule.0.end") so the form can show them next to the right input.
 */
export type ActionResult = { ok: true; id?: string; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const okResult = (message?: string, id?: string): ActionResult => ({ ok: true, message, id });
export const errorResult = (error: string, fieldErrors?: Record<string, string>): ActionResult => ({ ok: false, error, fieldErrors });

/** zod issues -> { "dotted.path": first message }, the shape the editors map back with setError. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.map(String).join(".") || "root";
    out[path] ??= issue.message;
  }
  return out;
}
