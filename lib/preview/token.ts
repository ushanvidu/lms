import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed preview claims (phase 6, draft-mode preview).
 *
 * The dashboard puts a short-lived *entry* token in the preview iframe's URL
 * (`{slug}.PLATFORM_DOMAIN/api/preview?token=…`). The route handler checks it, turns on Draft
 * Mode and sets a longer-lived *session* cookie for that host only. Draft Mode's own cookie
 * (`__prerender_bypass`) is the same value on every site of a build, so it can't say *which*
 * site may be previewed: every draft read also checks this site-bound cookie, and so does the
 * proxy before it lets an unpublished site through.
 *
 * Format: base64url(JSON claim) + "." + base64url(HMAC-SHA256). The key is derived from
 * BETTER_AUTH_SECRET with a purpose label, so it can't be confused with any other signature.
 * Pure apart from the secret argument (unit-tested).
 */

export const PREVIEW_COOKIE = "ts_preview";
/** The iframe URL is good for this long; it is minted on every dashboard render. */
export const PREVIEW_ENTRY_TTL_S = 120;
/** How long a preview session lasts on the site host. */
export const PREVIEW_SESSION_TTL_S = 8 * 60 * 60;

export type PreviewKind = "entry" | "session";
export type PreviewClaim = { kind: PreviewKind; siteId: string; slug: string; exp: number };

const b64 = (buf: Buffer) => buf.toString("base64url");

function key(secret: string): Buffer {
  return createHmac("sha256", secret).update("tutorsites:preview:v1").digest();
}

function mac(secret: string, payload: string): Buffer {
  return createHmac("sha256", key(secret)).update(payload).digest();
}

export function signPreview(claim: PreviewClaim, secret: string): string {
  const payload = b64(Buffer.from(JSON.stringify(claim)));
  return `${payload}.${b64(mac(secret, payload))}`;
}

/** The claim when the signature is valid, the kind matches and it hasn't expired; else null. */
export function verifyPreview(token: string | null | undefined, kind: PreviewKind, secret: string, nowS = Math.floor(Date.now() / 1000)): PreviewClaim | null {
  if (!token || token.length > 1024) return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  const expected = mac(secret, payload);
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  let claim: unknown;
  try {
    claim = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!isClaim(claim) || claim.kind !== kind || claim.exp <= nowS) return null;
  return claim;
}

function isClaim(v: unknown): v is PreviewClaim {
  if (typeof v !== "object" || v === null) return false;
  const c = v as Record<string, unknown>;
  return (c.kind === "entry" || c.kind === "session") && typeof c.siteId === "string" && typeof c.slug === "string" && typeof c.exp === "number";
}

/**
 * Paths the preview may open: the site's own pages only (no "//host" or scheme, so it can't be
 * turned into an open redirect). Anything else falls back to "/".
 */
export function safePreviewPath(path: string | null | undefined): string {
  if (!path || !/^\/(?!\/)[\w\-./%~]*$/.test(path) || path.includes("..")) return "/";
  return path;
}
