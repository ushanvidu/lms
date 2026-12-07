import { recordWebhookNonce } from "@/lib/db/platform";
import { env } from "@/lib/env";
import { verifyLmsRequest } from "@/lib/lms/signature";
import { readBodyLimited } from "@/lib/http/body";
import { sanitizeInput } from "@/lib/validation/sanitize";

const MAX_BODY = 256 * 1024;

export function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

/**
 * Read and authenticate a call from the LMS: size limit, HMAC signature, timestamp window, and a
 * nonce that may be used once. Returns the parsed JSON body, or the error response to send.
 */
export async function readSignedRequest(request: Request, source: "provision" | "lms-webhook"): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  // Unsigned requests are rejected before any database work, so they need no rate limit of their own.
  const bytes = await readBodyLimited(request, MAX_BODY);
  if (!bytes) return { ok: false, response: jsonResponse({ error: "payload_too_large" }, 413) };
  const raw = new TextDecoder().decode(bytes);

  const check = verifyLmsRequest(request.headers, raw, env().LMS_HMAC_SECRET, Math.floor(Date.now() / 1000));
  if (!check.ok) {
    // Not configured is our problem (503); everything else is the caller's (401). No detail is
    // returned beyond the reason code, which is safe to share with the LMS team.
    return { ok: false, response: jsonResponse({ error: check.reason }, check.reason === "not-configured" ? 503 : 401) };
  }
  if (!(await recordWebhookNonce(source, check.nonce))) return { ok: false, response: jsonResponse({ error: "replayed" }, 409) };

  try {
    // The signature covers the raw bytes; the parsed body is sanitised like every other input.
    return { ok: true, body: sanitizeInput(JSON.parse(raw) as unknown) };
  } catch {
    return { ok: false, response: jsonResponse({ error: "invalid_json" }, 400) };
  }
}
