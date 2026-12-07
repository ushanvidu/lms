/**
 * Argument scoping for forSite(siteId) (lib/db/tenant.ts). Pure: no Prisma import, unit-tested.
 *
 * Every query on a tenant model gets `AND siteId = <scope>` added to its filter, and every create
 * gets the siteId in its data. A caller cannot widen or move the scope: a filter naming another
 * site matches nothing, and a different siteId in `data` throws. Nested relation writes (connect, create, ... through a relation field) are refused,
 * because they could attach another site's row; write each model through its own delegate.
 */

export class TenantScopeError extends Error {
  constructor(message: string) {
    super(`[forSite] ${message}`);
    this.name = "TenantScopeError";
  }
}

/** Models with a siteId column, and their relation fields (kept in sync by tests/unit/tenant-scope.test.ts). */
export const TENANT_MODEL_RELATIONS = {
  Membership: ["site", "user"],
  SiteSettings: ["site"],
  TeacherProfile: ["site"],
  Asset: ["site"],
  Class: ["site", "venue"],
  Venue: ["site", "classes"],
  Result: ["site"],
  Testimonial: ["site"],
  Resource: ["site"],
  Post: ["site"],
  Video: ["site"],
  GalleryImage: ["site"],
  Faq: ["site"],
  Lead: ["site"],
  SiteSnapshot: ["site", "publishedOf"],
  AuditLog: ["site"],
  PageViewDaily: ["site"],
} as const satisfies Record<string, readonly string[]>;

/** The Site model itself is scoped by its id. Its relation fields: */
export const SITE_RELATIONS = [
  "publishedSnapshot", "memberships", "settings", "profile", "assets", "classes", "venues", "results",
  "testimonials", "resources", "posts", "videos", "gallery", "faqs", "leads", "snapshots", "auditLogs", "pageViews",
] as const;

export type TenantModelName = keyof typeof TENANT_MODEL_RELATIONS;
export type ScopedModelName = TenantModelName | "Site";

/** Platform-wide models that forSite never touches (auth, webhooks, rate limits). */
export const PLATFORM_MODELS = ["User", "Session", "Account", "Verification", "WebhookEvent", "RateLimit"] as const;

export function isTenantModel(model: string): model is TenantModelName {
  return Object.hasOwn(TENANT_MODEL_RELATIONS, model);
}

const CUID_LIKE = /^[a-z0-9_-]{8,64}$/i;

export function assertSiteId(siteId: unknown): asserts siteId is string {
  if (typeof siteId !== "string" || !CUID_LIKE.test(siteId)) {
    throw new TenantScopeError(`a valid siteId is required, got ${JSON.stringify(siteId)}`);
  }
}

type Args = Record<string, unknown>;

const isObject = (v: unknown): v is Args => typeof v === "object" && v !== null && !Array.isArray(v);

/** Operations whose `where` is a filter (findMany style) or a unique selector (findUnique style). */
const WHERE_OPERATIONS = new Set([
  "findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate",
  "groupBy", "update", "updateMany", "updateManyAndReturn", "delete", "deleteMany", "upsert",
]);
const CREATE_OPERATIONS = new Set(["create", "createMany", "createManyAndReturn"]);
const UPDATE_OPERATIONS = new Set(["update", "updateMany", "updateManyAndReturn"]);

/** Site operations allowed through forSite: read and update its own row. Creating and deleting sites is platform work. */
const SITE_OPERATIONS = new Set(["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "update"]);

/**
 * AND the scope onto the caller's filter. Overwriting the caller's siteId (or a Site's id) would
 * silently retarget the query at this site; ANDing makes a filter that names another site match
 * nothing. Works for unique selectors too: Prisma accepts extra filters next to the unique field.
 */
function scopeWhere(where: unknown, key: "siteId" | "id", siteId: string): Args {
  if (where !== undefined && !isObject(where)) throw new TenantScopeError("`where` must be an object");
  const w: Args = where ?? {};
  const and = w.AND === undefined ? [] : Array.isArray(w.AND) ? w.AND : [w.AND];
  return { ...w, AND: [...and, { [key]: siteId }] };
}

function checkData(data: unknown, model: ScopedModelName, siteId: string, mode: "create" | "update"): Args {
  if (!isObject(data)) throw new TenantScopeError(`${model}: \`data\` must be an object`);
  const relations: readonly string[] = model === "Site" ? SITE_RELATIONS : TENANT_MODEL_RELATIONS[model];
  for (const field of relations) {
    if (field in data) throw new TenantScopeError(`${model}.${field}: nested relation writes are not allowed; set the id column and write the related model through forSite`);
  }
  if (model === "Site") {
    if ("id" in data) throw new TenantScopeError("Site.id cannot be changed");
    return data;
  }
  if ("siteId" in data && data.siteId !== siteId) throw new TenantScopeError(`${model}: data.siteId belongs to another site`);
  return mode === "create" ? { ...data, siteId } : data;
}

/**
 * Scope one operation's arguments. Returns new args; never mutates the input.
 * Throws TenantScopeError for operations forSite doesn't allow.
 */
export function scopeArgs(model: string, operation: string, args: unknown, siteId: string): Args {
  assertSiteId(siteId);
  if (model !== "Site" && !isTenantModel(model)) throw new TenantScopeError(`${model} is not a tenant model; use lib/db/platform.ts`);
  const a: Args = isObject(args) ? { ...args } : {};

  if (model === "Site") {
    if (!SITE_OPERATIONS.has(operation)) throw new TenantScopeError(`Site.${operation} is not allowed through forSite`);
    a.where = scopeWhere(a.where, "id", siteId);
    if (operation === "update") a.data = checkData(a.data, "Site", siteId, "update");
    return a;
  }

  if (WHERE_OPERATIONS.has(operation)) a.where = scopeWhere(a.where, "siteId", siteId);

  if (CREATE_OPERATIONS.has(operation)) {
    a.data = Array.isArray(a.data) ? a.data.map((d) => checkData(d, model, siteId, "create")) : checkData(a.data, model, siteId, "create");
  } else if (UPDATE_OPERATIONS.has(operation)) {
    a.data = checkData(a.data, model, siteId, "update");
  } else if (operation === "upsert") {
    a.create = checkData(a.create, model, siteId, "create");
    a.update = checkData(a.update, model, siteId, "update");
  } else if (!WHERE_OPERATIONS.has(operation)) {
    throw new TenantScopeError(`${model}.${operation} is not supported through forSite`);
  }
  return a;
}
