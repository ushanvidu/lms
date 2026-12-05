"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createEnquiryLead, siteAcceptsEnquiries } from "@/lib/db/leads";
import { consumeRateLimit } from "@/lib/db/rate-limit";
import { env } from "@/lib/env";
import { HONEYPOT_FIELD, parseEnquiry, type EnquiryState } from "@/lib/validation/lead";

/** Hash the client IP with the app secret: rate limits work without storing raw IPs. */
async function clientKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${env().BETTER_AUTH_SECRET}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Public enquiry form. Defences: zod validation, a honeypot field (bots get a fake success),
 * per-visitor and per-site rate limits in Postgres. Cloudflare Turnstile is added in phase 8.
 */
export async function submitEnquiry(_previous: EnquiryState, form: FormData): Promise<EnquiryState> {
  if (String(form.get(HONEYPOT_FIELD) ?? "") !== "") return { status: "success" };

  const parsed = parseEnquiry(form);
  if (!parsed.ok) return { status: "error", error: "invalid", fields: parsed.fields };
  const input = parsed.data;

  try {
    if (!(await siteAcceptsEnquiries(input.siteId))) return { status: "error", error: "server", fields: [] };
    const visitor = await clientKey();
    const allowed =
      (await consumeRateLimit(`enquiry:visitor:${input.siteId}:${visitor}`, 5, 600)) &&
      (await consumeRateLimit(`enquiry:site:${input.siteId}`, 60, 3600));
    if (!allowed) return { status: "error", error: "rate", fields: [] };
    await createEnquiryLead(input);
    return { status: "success" };
  } catch (error) {
    console.error("[enquiry] failed", error);
    return { status: "error", error: "server", fields: [] };
  }
}
