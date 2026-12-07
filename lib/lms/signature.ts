import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed calls from the LMS (/api/provision, /api/lms/webhook). The LMS sends three headers:
 *
 *   X-TutorSites-Timestamp: unix seconds
 *   X-TutorSites-Nonce:     16-128 chars of [A-Za-z0-9_-], unique per request
 *   X-TutorSites-Signature: v1=<hex HMAC-SHA256(LMS_HMAC_SECRET, "v1:{timestamp}:{nonce}:{raw body}")>
 *
 * We accept a timestamp within 5 minutes of our clock and each nonce once (WebhookEvent), so a
 * captured request can't be replayed. Pure apart from the clock argument.
 */
export const SIGNATURE_HEADERS = { timestamp: "x-tutorsites-timestamp", nonce: "x-tutorsites-nonce", signature: "x-tutorsites-signature" } as const;
export const MAX_SKEW_S = 300;
const NONCE = /^[A-Za-z0-9_-]{16,128}$/;

function digest(secret: string, timestamp: string, nonce: string, body: string): string {
  return createHmac("sha256", secret).update(`v1:${timestamp}:${nonce}:${body}`).digest("hex");
}

export function signLmsRequest(body: string, secret: string, nowS: number, nonce: string): Record<string, string> {
  const timestamp = String(nowS);
  return {
    [SIGNATURE_HEADERS.timestamp]: timestamp,
    [SIGNATURE_HEADERS.nonce]: nonce,
    [SIGNATURE_HEADERS.signature]: `v1=${digest(secret, timestamp, nonce, body)}`,
  };
}

export type SignatureCheck = { ok: true; nonce: string } | { ok: false; reason: "not-configured" | "missing" | "stale" | "bad-nonce" | "bad-signature" };

export function verifyLmsRequest(headers: Headers, body: string, secret: string | undefined, nowS: number): SignatureCheck {
  if (!secret) return { ok: false, reason: "not-configured" };
  const timestamp = headers.get(SIGNATURE_HEADERS.timestamp);
  const nonce = headers.get(SIGNATURE_HEADERS.nonce);
  const signature = headers.get(SIGNATURE_HEADERS.signature);
  if (!timestamp || !nonce || !signature) return { ok: false, reason: "missing" };
  if (!/^\d{1,12}$/.test(timestamp) || Math.abs(nowS - Number(timestamp)) > MAX_SKEW_S) return { ok: false, reason: "stale" };
  if (!NONCE.test(nonce)) return { ok: false, reason: "bad-nonce" };
  const given = /^v1=([0-9a-f]{64})$/.exec(signature)?.[1];
  if (!given) return { ok: false, reason: "bad-signature" };
  const expected = Buffer.from(digest(secret, timestamp, nonce, body), "hex");
  if (!timingSafeEqual(Buffer.from(given, "hex"), expected)) return { ok: false, reason: "bad-signature" };
  return { ok: true, nonce };
}
