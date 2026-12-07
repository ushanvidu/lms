import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLATFORM_MODELS, SITE_RELATIONS, scopeArgs, TENANT_MODEL_RELATIONS, TenantScopeError } from "@/lib/db/tenant-scope";

const A = "site_aaaaaaaa";
const B = "site_bbbbbbbb";

describe("scopeArgs: reads, updates and deletes", () => {
  it.each(["findMany", "findFirst", "findFirstOrThrow", "count", "aggregate", "groupBy", "updateMany", "deleteMany"])("%s gets siteId forced into where", (op) => {
    const data = op === "updateMany" ? { data: { sortOrder: 1 } } : {};
    expect(scopeArgs("Class", op, { where: { status: "OPEN" }, ...data }, A).where).toEqual({ status: "OPEN", AND: [{ siteId: A }] });
    expect(scopeArgs("Class", op, { ...data }, A).where).toEqual({ AND: [{ siteId: A }] });
  });

  it("findUnique/update/delete by id also require the site", () => {
    for (const op of ["findUnique", "findUniqueOrThrow", "delete"]) {
      expect(scopeArgs("Post", op, { where: { id: "p1" } }, A).where).toEqual({ id: "p1", AND: [{ siteId: A }] });
    }
    expect(scopeArgs("Post", "update", { where: { id: "p1" }, data: { slug: "x" } }, A)).toEqual({ where: { id: "p1", AND: [{ siteId: A }] }, data: { slug: "x" } });
  });

  it("keeps the caller's filter and ANDs the scope, so naming another site matches nothing", () => {
    expect(scopeArgs("Lead", "findMany", { where: { siteId: B } }, A).where).toEqual({ siteId: B, AND: [{ siteId: A }] });
    expect(scopeArgs("Lead", "findMany", { where: { OR: [{ siteId: B }], AND: { name: "x" } } }, A).where).toEqual({
      OR: [{ siteId: B }],
      AND: [{ name: "x" }, { siteId: A }],
    });
    expect(scopeArgs("Lead", "findMany", { where: { AND: [{ name: "x" }] } }, A).where).toEqual({ AND: [{ name: "x" }, { siteId: A }] });
  });

  it("does not mutate the caller's arguments", () => {
    const args = { where: { id: "x" } };
    scopeArgs("Class", "findUnique", args, A);
    expect(args).toEqual({ where: { id: "x" } });
  });
});

describe("scopeArgs: creates", () => {
  it("adds the siteId to every created row", () => {
    expect(scopeArgs("Faq", "create", { data: { question: {}, answer: {} } }, A).data).toEqual({ question: {}, answer: {}, siteId: A });
    expect(scopeArgs("Faq", "createMany", { data: [{ sortOrder: 1 }, { sortOrder: 2, siteId: A }] }, A).data).toEqual([
      { sortOrder: 1, siteId: A },
      { sortOrder: 2, siteId: A },
    ]);
  });

  it("refuses rows for another site", () => {
    expect(() => scopeArgs("Faq", "create", { data: { siteId: B } }, A)).toThrow(TenantScopeError);
    expect(() => scopeArgs("Faq", "createMany", { data: [{}, { siteId: B }] }, A)).toThrow(TenantScopeError);
    expect(() => scopeArgs("Class", "update", { where: { id: "c" }, data: { siteId: B } }, A)).toThrow(/another site/);
  });

  it("upserts scope where, create and update", () => {
    const out = scopeArgs("Venue", "upsert", { where: { id: "v" }, create: { town: "Galle" }, update: { town: "Matara" } }, A);
    expect(out).toEqual({ where: { id: "v", AND: [{ siteId: A }] }, create: { town: "Galle", siteId: A }, update: { town: "Matara" } });
  });

  it("refuses nested relation writes, which could attach another site's rows", () => {
    expect(() => scopeArgs("Class", "update", { where: { id: "c" }, data: { venue: { connect: { id: "venue-of-b" } } } }, A)).toThrow(/nested relation/);
    expect(() => scopeArgs("Class", "create", { data: { site: { connect: { id: B } } } }, A)).toThrow(/nested relation/);
    expect(() => scopeArgs("Site", "update", { where: { id: A }, data: { classes: { connect: { id: "class-of-b" } } } }, A)).toThrow(/nested relation/);
    // Scalar-list updates such as { set: [...] } are fine: they are not relations.
    expect(() => scopeArgs("SiteSettings", "update", { where: { siteId: A }, data: { sectionOrder: { set: ["HERO"] } } }, A)).not.toThrow();
  });
});

describe("scopeArgs: Site and non-tenant models", () => {
  it("scopes Site by its id and allows only reads and updates", () => {
    expect(scopeArgs("Site", "findUnique", { where: { slug: "kavindu-maths" } }, A).where).toEqual({ slug: "kavindu-maths", AND: [{ id: A }] });
    expect(scopeArgs("Site", "findUnique", { where: { id: B } }, A).where).toEqual({ id: B, AND: [{ id: A }] });
    expect(scopeArgs("Site", "findMany", {}, A).where).toEqual({ AND: [{ id: A }] });
    for (const op of ["create", "createMany", "delete", "deleteMany", "upsert", "updateMany"]) {
      expect(() => scopeArgs("Site", op, {}, A)).toThrow(TenantScopeError);
    }
    expect(() => scopeArgs("Site", "update", { where: { id: A }, data: { id: B } }, A)).toThrow(TenantScopeError);
  });

  it.each(PLATFORM_MODELS)("refuses the platform model %s", (model) => {
    expect(() => scopeArgs(model, "findMany", {}, A)).toThrow(/not a tenant model/);
  });

  it.each(["", "  ", "x", null, undefined, 42, "a'; drop table"])("refuses siteId %j", (siteId) => {
    expect(() => scopeArgs("Class", "findMany", {}, siteId as string)).toThrow(TenantScopeError);
  });
});

/** Parse schema.prisma so the relation lists in tenant-scope.ts can't drift from the schema. */
describe("tenant model list matches prisma/schema.prisma", () => {
  const schema = readFileSync(new URL("../../prisma/schema.prisma", import.meta.url), "utf8");
  const models = new Map<string, { fields: string[]; relations: string[] }>();
  const names = [...schema.matchAll(/^model (\w+) \{/gm)].map((m) => m[1]);
  for (const m of schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
    const lines = m[2].split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//") && !l.startsWith("@@"));
    const fields = lines.map((l) => l.split(/\s+/));
    models.set(m[1], {
      fields: fields.map((f) => f[0]),
      relations: fields.filter((f) => names.includes(f[1]?.replace(/[?[\]]/g, ""))).map((f) => f[0]),
    });
  }

  it("lists every model with a siteId column as a tenant model", () => {
    const withSiteId = [...models].filter(([, m]) => m.fields.includes("siteId")).map(([n]) => n).sort();
    expect(Object.keys(TENANT_MODEL_RELATIONS).sort()).toEqual(withSiteId);
  });

  it("knows every relation field of every tenant model and of Site", () => {
    for (const [model, relations] of Object.entries(TENANT_MODEL_RELATIONS)) {
      expect([...relations].sort(), model).toEqual(models.get(model)!.relations.sort());
    }
    expect([...SITE_RELATIONS].sort()).toEqual(models.get("Site")!.relations.sort());
  });

  it("classifies every other model as a platform model", () => {
    const rest = names.filter((n) => n !== "Site" && !Object.hasOwn(TENANT_MODEL_RELATIONS, n)).sort();
    expect([...PLATFORM_MODELS].sort()).toEqual(rest);
  });
});
