import { env } from "@/lib/env";

/**
 * Error monitoring hook (phase 8). Every server error goes through reportError():
 *  - Next's own errors via instrumentation.ts (onRequestError: renders, route handlers, actions);
 *  - errors our code catches and turns into a friendly message (runAction, public forms, uploads).
 *
 * It always writes one JSON line to stderr (Vercel/VPS logs), and, when ERROR_WEBHOOK_URL is set,
 * POSTs the same JSON there (Slack/Discord-style webhook, an Sentry/Better Stack ingest endpoint,
 * or our own collector). No SDK: swapping in a vendor SDK later means changing this file only.
 *
 * Reports never carry request bodies, headers, cookies or query strings (preview and login tokens
 * live there), and phone numbers and email addresses in messages are masked.
 */

export type ErrorContext = {
  /** Where it happened, e.g. "next.render", "action.saveClass", "enquiry", "proxy.lookup". */
  source: string;
  path?: string;
  method?: string;
  routePath?: string;
  /** Small, non-personal facts (ids, counts). */
  extra?: Record<string, string | number | boolean | null>;
};

export type ErrorReport = {
  time: string;
  level: "error";
  source: string;
  name: string;
  message: string;
  digest?: string;
  stack?: string;
  path?: string;
  method?: string;
  routePath?: string;
  extra?: Record<string, string | number | boolean | null>;
  release?: string;
  environment: string;
};

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(?:\+94|\b0)\s?7\d[\s-]?\d{3}[\s-]?\d{4}\b|\+\d{10,14}\b/g;
const SECRETISH = /\b(token|secret|password|signature|authorization)=([^&\s]+)/gi;

export function redact(text: string): string {
  return text.replace(EMAIL, "[email]").replace(PHONE, "[number]").replace(SECRETISH, "$1=[redacted]");
}

export function buildReport(error: unknown, ctx: ErrorContext, now = new Date(), source: Record<string, string | undefined> = process.env): ErrorReport {
  const err = error instanceof Error ? error : null;
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : undefined;
  return {
    time: now.toISOString(),
    level: "error",
    source: ctx.source,
    name: err?.name ?? typeof error,
    message: redact(err?.message ?? String(error)).slice(0, 1000),
    ...(digest ? { digest } : {}),
    ...(err?.stack ? { stack: redact(err.stack).split("\n").slice(0, 12).join("\n") } : {}),
    ...(ctx.path ? { path: ctx.path.split("?")[0].slice(0, 300) } : {}),
    ...(ctx.method ? { method: ctx.method } : {}),
    ...(ctx.routePath ? { routePath: ctx.routePath } : {}),
    ...(ctx.extra ? { extra: ctx.extra } : {}),
    ...(source.VERCEL_GIT_COMMIT_SHA ? { release: source.VERCEL_GIT_COMMIT_SHA.slice(0, 12) } : {}),
    environment: source.VERCEL_ENV ?? source.NODE_ENV ?? "development",
  };
}

/** Never throws, never takes longer than ~3 s. */
export async function reportError(error: unknown, ctx: ErrorContext): Promise<void> {
  let report: ErrorReport;
  try {
    report = buildReport(error, ctx);
    console.error(JSON.stringify(report));
  } catch {
    console.error("[monitoring] could not build an error report", ctx.source);
    return;
  }
  let url: string | undefined;
  try {
    url = env().ERROR_WEBHOOK_URL;
  } catch {
    return; // invalid env: the error above is already logged
  }
  if (!url) return;
  try {
    await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(report), signal: AbortSignal.timeout(3000) });
  } catch {
    console.error("[monitoring] webhook unreachable");
  }
}
