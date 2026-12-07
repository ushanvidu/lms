"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createDownloadLead, createEnquiryLead, findGatedResource, siteAcceptsEnquiries } from "@/lib/db/leads";
import { PLANS } from "@/lib/plans";
import { assetUrl } from "@/lib/storage/url";
import { consumeRateLimit } from "@/lib/db/rate-limit";
import { env } from "@/lib/env";
import { HONEYPOT_FIELD, parseEnquiry, parseResourceRequest, type EnquiryState, type FormValues, type GateState } from "@/lib/validation/lead";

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
  const result = await enquiryResult(form);
  return result.status === "error" ? { ...result, values: typedValues(form, ["name", "phone", "classId", "message"]) } : result;
}

/** The visitor's own input, echoed back on errors (lib/validation/lead-form.ts FormValues). */
function typedValues(form: FormData, keys: readonly (keyof FormValues)[]): FormValues {
  const values: FormValues = {};
  for (const key of keys) {
    const v = form.get(key);
    if (typeof v === "string" && v) values[key] = v.slice(0, 1000);
  }
  return values;
}

async function enquiryResult(form: FormData): Promise<EnquiryState> {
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

/**
 * "Get it free" for a gated resource (Pro). Same defences as the enquiry form; the visitor's name
 * and phone become a RESOURCE_DOWNLOAD lead and the answer carries the file's address. (The file
 * itself isn't secret: gating collects leads, it doesn't protect the file.)
 */
export async function requestResource(_previous: GateState, form: FormData): Promise<GateState> {
  const result = await resourceResult(form);
  return result.status === "error" ? { ...result, values: typedValues(form, ["name", "phone"]) } : result;
}

async function resourceResult(form: FormData): Promise<GateState> {
  const parsed = parseResourceRequest(form);
  if (String(form.get(HONEYPOT_FIELD) ?? "") !== "") return { status: "error", error: "server", fields: [] };
  if (!parsed.ok) return { status: "error", error: "invalid", fields: parsed.fields };
  const input = parsed.data;
  try {
    const resource = await findGatedResource(input.siteId, input.resourceId);
    const href = resource ? (resource.url ?? (resource.assetKey ? assetUrl(resource.assetKey) : null)) : null;
    if (!resource || !href || !PLANS[resource.plan].gatedResources) return { status: "error", error: "server", fields: [] };
    const visitor = await clientKey();
    const allowed =
      (await consumeRateLimit(`gate:visitor:${input.siteId}:${visitor}`, 10, 600)) &&
      (await consumeRateLimit(`gate:site:${input.siteId}`, 200, 3600));
    if (!allowed) return { status: "error", error: "rate", fields: [] };
    await createDownloadLead(input);
    return { status: "success", url: href, external: resource.url !== null };
  } catch (error) {
    console.error("[resource-gate] failed", error);
    return { status: "error", error: "server", fields: [] };
  }
}
