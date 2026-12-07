import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { env } from "@/lib/env";
import { pendingDomainSites, pruneExpired, sitesWithPostsDue } from "@/lib/db/maintenance";
import { postsTag, siteTag } from "@/lib/content/queries";
import { refreshDomain } from "@/lib/domains/service";
import { reportError } from "@/lib/monitoring/report";

/**
 * Maintenance job, every 15 minutes (vercel.json `schedules`; on a VPS, a cron/systemd timer
 * calling it with curl). Protected by CRON_SECRET as a Bearer token (D60).
 *  1. Scheduled posts whose time came: their posts cache is expired, so they appear at once.
 *  2. Pending custom domains are re-checked (up to 20 per run).
 *  3. Expired rows are pruned: rate-limit windows, LMS nonces, verifications, sessions, and
 *     page view counts past the retention period.
 * Every step is idempotent; overlapping or repeated runs are harmless.
 */
export const maxDuration = 60;

const POST_WINDOW_MS = 30 * 60_000; // two runs' worth, so one missed run loses nothing

function authorised(request: Request, secret: string | undefined): boolean {
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function run(request: Request): Promise<Response> {
  const secret = env().CRON_SECRET;
  if (!secret) return Response.json({ error: "not_configured" }, { status: 503 });
  if (!authorised(request, secret)) return Response.json({ error: "unauthorized" }, { status: 401 });

  const now = new Date();
  const result: Record<string, unknown> = {};
  const step = async (name: string, body: () => Promise<unknown>) => {
    try {
      result[name] = await body();
    } catch (error) {
      result[name] = "failed";
      await reportError(error, { source: `cron.${name}` });
    }
  };

  await step("scheduledPosts", async () => {
    const sites = await sitesWithPostsDue(new Date(now.getTime() - POST_WINDOW_MS), now);
    for (const id of sites) revalidateTag(postsTag(id), { expire: 0 });
    return sites.length;
  });
  await step("domains", async () => {
    const sites = await pendingDomainSites(20);
    let verified = 0;
    for (const id of sites) {
      if ((await refreshDomain(id, null)) === "VERIFIED") {
        verified++;
        revalidateTag(siteTag(id), "max");
      }
    }
    return { checked: sites.length, verified };
  });
  await step("pruned", () => pruneExpired(now));

  return Response.json({ ok: true, ...result }, { headers: { "cache-control": "no-store" } });
}

export const GET = run;
export const POST = run;
