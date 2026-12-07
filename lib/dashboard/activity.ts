/**
 * Plain-English labels for audit log entries (dashboard Activity page). Pure, so a unit test can
 * check that every action the code writes has a label.
 */

const KIND_LABEL: Record<string, string> = {
  class: "a class",
  venue: "a venue",
  result: "a result",
  testimonial: "a testimonial",
  resource: "a resource",
  video: "a video",
  gallery: "a gallery photo",
  faq: "a question",
  post: "a post",
};

const OP_LABEL: Record<string, string> = { create: "Added", update: "Edited", delete: "Deleted", reorder: "Reordered" };

const FIXED: Record<string, string> = {
  "site.create": "Created the site",
  "site.publish": "Published the site",
  "edit.settings.languages": "Changed the site's languages",
  "edit.settings.details": "Changed subjects, levels or town",
  "edit.settings.contact": "Changed contact details",
  "edit.settings.sections": "Changed the sections",
  "edit.settings.theme": "Changed the theme",
  "edit.settings.seo": "Changed the Google title and description",
  "edit.settings.copy": "Changed the site texts",
  "edit.profile.hero": "Edited the top of the page",
  "edit.profile.about": "Edited the About section",
  "edit.profile.stats": "Edited the results counters",
  "edit.profile.portrait": "Changed the portrait",
  "edit.class.import": "Imported classes from the LMS",
  "asset.upload": "Uploaded a file",
  "lead.status": "Updated an enquiry",
  "lead.export": "Downloaded the enquiries (CSV)",
  "checklist.share": "Shared the site link",
  "domain.connect": "Connected a custom domain",
  "domain.status": "Custom domain status changed",
  "domain.disconnect": "Removed the custom domain",
  "admin.suspend": "Site suspended by Tecla",
  "admin.unsuspend": "Site restored by Tecla",
  "admin.plan": "Plan changed by Tecla",
  "admin.impersonate": "Tecla support signed in as the owner",
  "lms.provision": "Account created from the LMS",
  "lms.plan": "Plan changed in the LMS",
  "lms.class.updated": "Seats or status updated from the LMS",
  "lms.class.removed": "Class closed by the LMS",
};

export function describeAction(action: string): string {
  const fixed = FIXED[action];
  if (fixed) return fixed;
  const [scope, kind, op] = action.split(".");
  if (scope === "post" && kind && OP_LABEL[kind]) return `${OP_LABEL[kind]} a post`;
  if (scope === "edit" && kind && op && KIND_LABEL[kind] && OP_LABEL[op]) return op === "reorder" ? `Reordered ${pluralKind(kind)}` : `${OP_LABEL[op]} ${KIND_LABEL[kind]}`;
  return action;
}

function pluralKind(kind: string): string {
  return { class: "classes", gallery: "gallery photos", faq: "questions", venue: "venues" }[kind] ?? `${kind}s`;
}

/** Who did it, as the Activity page shows it. */
export function describeActor(entry: { actorName: string | null; impersonatorName: string | null; action: string }): string {
  if (entry.action.startsWith("lms.")) return "LMS";
  if (entry.impersonatorName) return `${entry.impersonatorName} (Tecla support, as ${entry.actorName ?? "the owner"})`;
  if (entry.action.startsWith("admin.")) return entry.actorName ? `${entry.actorName} (Tecla)` : "Tecla";
  return entry.actorName ?? "Someone no longer on this site";
}
