import { env, type Env } from "@/lib/env";
import { canonicalCustomDomain, type SiteHostRecord } from "@/lib/tenancy/route";

/**
 * Cloudflare Turnstile on the public forms (enquiry, "get it free"). No dependency: the widget
 * script loads from Cloudflare on the visitor's first interaction with a form, and the server
 * checks the token with the siteverify API.
 *
 * Where it runs: on {slug}.PLATFORM_DOMAIN (a widget's hostname list covers its subdomains). A
 * teacher's own domain isn't on that list, so custom domains get the widget only with
 * TURNSTILE_CUSTOM_DOMAINS=1 (a widget that allows any hostname); otherwise they rely on the
 * honeypot and rate limits. The page and the action apply the same rule, so they always agree.
 */

export const TURNSTILE_FIELD = "cf-turnstile-response";
export type TurnstileAction = "enquiry" | "resource";

/** The site key to render, or null when the form has no widget. */
export function turnstileSiteKey(e: Pick<Env, "TURNSTILE_SITE_KEY" | "TURNSTILE_CUSTOM_DOMAINS">, onCustomDomain: boolean): string | null {
  if (!e.TURNSTILE_SITE_KEY) return null;
  if (onCustomDomain && e.TURNSTILE_CUSTOM_DOMAINS !== "1") return null;
  return e.TURNSTILE_SITE_KEY;
}

/** The key for a site's public forms (served on its verified custom domain, or its subdomain). */
export function siteTurnstileKey(site: Pick<SiteHostRecord, "customDomain" | "domainStatus">): string | null {
  return turnstileSiteKey(env(), canonicalCustomDomain(site) !== null);
}

export type TurnstileResult = { ok: true } | { ok: false; reason: "missing" | "rejected" | "unavailable" };

type SiteverifyResponse = { success?: boolean; action?: string; "error-codes"?: string[] };

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Checks a token. Rejected tokens, a wrong action and missing tokens fail. If Cloudflare itself
 * can't be reached (timeout, 5xx) the form is let through ("unavailable" is reported, not
 * enforced), so a Cloudflare outage doesn't stop parents contacting teachers; rate limits still
 * apply (D57).
 */
export async function verifyTurnstile(
  token: string | null,
  opts: { secret: string; action: TurnstileAction; remoteIp?: string | null; fetchImpl?: typeof fetch; timeoutMs?: number },
): Promise<TurnstileResult> {
  if (!token || token.length > 2048) return { ok: false, reason: "missing" };
  const body = new URLSearchParams({ secret: opts.secret, response: token });
  if (opts.remoteIp) body.set("remoteip", opts.remoteIp);
  let data: SiteverifyResponse;
  try {
    const response = await (opts.fetchImpl ?? fetch)(SITEVERIFY, { method: "POST", body, signal: AbortSignal.timeout(opts.timeoutMs ?? 5000) });
    if (response.status >= 500) return { ok: false, reason: "unavailable" };
    data = (await response.json()) as SiteverifyResponse;
  } catch {
    return { ok: false, reason: "unavailable" };
  }
  if (data.success !== true) {
    // internal-error is Cloudflare's own failure, not the visitor's.
    return data["error-codes"]?.includes("internal-error") ? { ok: false, reason: "unavailable" } : { ok: false, reason: "rejected" };
  }
  if (data.action && data.action !== opts.action) return { ok: false, reason: "rejected" };
  return { ok: true };
}
