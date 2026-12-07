import { ANY_SITE_ROLE, siteAccess } from "@/lib/auth/access";
import { forSite } from "@/lib/db/tenant";
import { writeAudit } from "@/lib/db/site-content";
import { pickText } from "@/lib/dashboard/form-values";
import { toCsv } from "@/lib/dashboard/csv";
import { consumeRateLimit } from "@/lib/db/rate-limit";

/** Enquiries as CSV (all statuses), newest first. Members of the site only. */
export async function GET(_request: Request, { params }: RouteContext<"/dashboard/sites/[siteId]/leads/export">) {
  const { siteId } = await params;
  const actor = /^[a-z0-9]{8,64}$/i.test(siteId) ? await siteAccess(siteId, ANY_SITE_ROLE) : null;
  if (!actor) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  if (!(await consumeRateLimit(`export:${actor.userId}`, 30, 3600))) return new Response("Too many exports in the last hour. Please try again later.", { status: 429, headers: { "cache-control": "no-store" } });
  const db = forSite(siteId);
  const [site, leads, classes, resources] = await Promise.all([
    db.site.findUnique({ where: { id: siteId }, select: { slug: true } }),
    db.lead.findMany({ orderBy: { createdAt: "desc" }, take: 10_000 }),
    db.class.findMany({ select: { id: true, subject: true, gradeOrBatch: true } }),
    db.resource.findMany({ select: { id: true, title: true } }),
  ]);
  const resourceLabel = new Map(resources.map((r) => [r.id, pickText(r.title)]));
  const classLabel = new Map(classes.map((c) => [c.id, `${pickText(c.subject)} ${pickText(c.gradeOrBatch)}`.trim()]));
  const time = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Colombo" });
  const csv = toCsv(
    ["Received (Sri Lanka time)", "Name", "Phone", "Email", "Class", "Resource", "Message", "Language", "Kind", "Status"],
    leads.map((l) => [time.format(l.createdAt), l.name, l.phone, l.email, l.classId ? (classLabel.get(l.classId) ?? "") : "", l.resourceId ? (resourceLabel.get(l.resourceId) ?? "") : "", l.message, l.locale, l.kind, l.status]),
  );
  await writeAudit(siteId, { actorId: actor.userId, impersonatorId: actor.impersonatorId, action: "lead.export", entity: "Lead", diff: { rows: leads.length } });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${site?.slug ?? "site"}-enquiries-${day}.csv"`,
      "cache-control": "private, no-store",
    },
  });
}
