"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireSiteAccess } from "@/lib/auth/access";
import { siteTag } from "@/lib/content/queries";
import { connectDomain, disconnectDomain, DomainActionError, refreshDomain } from "@/lib/domains/service";
import { env } from "@/lib/env";
import { customDomainSchema } from "@/lib/validation/domain";
import { consumeRateLimit } from "@/lib/db/rate-limit";
import { reportError } from "@/lib/monitoring/report";

/** Custom-domain actions for the dashboard. Only site owners (and super-admins) manage domains. */

export type DomainFormState = { status: "idle" | "ok" | "error"; message: string | null };

const siteIdSchema = z.string().min(8).max(64);

/** Connect and check call DNS or the Vercel API: 20 per site per hour is plenty for a person. */
async function limited(siteId: string): Promise<DomainFormState | null> {
  return (await consumeRateLimit(`domain:${siteId}`, 20, 3600)) ? null : { status: "error", message: "Too many checks in the last hour. DNS changes take time; please try again later." };
}

async function failure(error: unknown): Promise<DomainFormState> {
  if (error instanceof DomainActionError) return { status: "error", message: error.message };
  await reportError(error, { source: "action.domain" });
  return { status: "error", message: "Something went wrong. Please try again." };
}

const STATUS_MESSAGE = {
  VERIFIED: "Your domain is live.",
  PENDING: "Domain added. Add the DNS records below, then press “Check now”.",
  FAILED: "The domain couldn't be connected.",
  NONE: "No domain connected.",
} as const;

export async function connectDomainAction(_prev: DomainFormState, form: FormData): Promise<DomainFormState> {
  const siteId = siteIdSchema.parse(form.get("siteId"));
  const actor = await requireSiteAccess(siteId, ["OWNER"]);
  const parsed = customDomainSchema(env().PLATFORM_DOMAIN).safeParse(String(form.get("domain") ?? ""));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Enter a valid domain" };
  const refused = await limited(siteId);
  if (refused) return refused;
  try {
    const status = await connectDomain(siteId, parsed.data, actor);
    updateTag(siteTag(siteId));
    refresh(); // re-render the dashboard page with the new state
    return { status: "ok", message: STATUS_MESSAGE[status] };
  } catch (error) {
    return await failure(error);
  }
}

export async function checkDomainAction(_prev: DomainFormState, form: FormData): Promise<DomainFormState> {
  const siteId = siteIdSchema.parse(form.get("siteId"));
  const actor = await requireSiteAccess(siteId, ["OWNER"]);
  const refused = await limited(siteId);
  if (refused) return refused;
  try {
    const status = await refreshDomain(siteId, actor);
    updateTag(siteTag(siteId));
    refresh(); // re-render the dashboard page with the new state
    return { status: "ok", message: status === "VERIFIED" ? STATUS_MESSAGE.VERIFIED : "Not ready yet. DNS changes can take up to a few hours; check again later." };
  } catch (error) {
    return await failure(error);
  }
}

export async function disconnectDomainAction(_prev: DomainFormState, form: FormData): Promise<DomainFormState> {
  const siteId = siteIdSchema.parse(form.get("siteId"));
  const actor = await requireSiteAccess(siteId, ["OWNER"]);
  try {
    await disconnectDomain(siteId, actor);
    updateTag(siteTag(siteId));
    refresh(); // re-render the dashboard page with the new state
    return { status: "ok", message: "Domain removed. Your site is back on its free address." };
  } catch (error) {
    return await failure(error);
  }
}
