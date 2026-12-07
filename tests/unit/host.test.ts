import { describe, expect, it } from "vitest";
import { classifyHost, encodeSiteParam, isDomainName, matchPathFallback, parseSiteParam, sitePath, withBasePath } from "@/lib/tenancy/host";

describe("classifyHost (dev: localhost:3000)", () => {
  const platform = "localhost:3000";
  it.each([
    ["localhost:3000", { kind: "platform" }],
    ["app.localhost:3000", { kind: "app" }],
    ["APP.LOCALHOST:3000", { kind: "app" }],
    ["www.localhost:3000", { kind: "www" }],
    ["kavindu-maths.localhost:3000", { kind: "subdomain", slug: "kavindu-maths" }],
    ["a.b.localhost:3000", { kind: "invalid" }],
    ["-bad.localhost:3000", { kind: "invalid" }],
    ["", { kind: "invalid" }],
  ])("%s", (host, expected) => {
    expect(classifyHost(host, platform)).toEqual(expected);
  });
});

describe("classifyHost (production: tutorsites.lk)", () => {
  const platform = "tutorsites.lk";
  it.each([
    ["tutorsites.lk", { kind: "platform" }],
    ["tutorsites.lk.", { kind: "platform" }],
    ["tutorsites.lk:443", { kind: "platform" }],
    ["app.tutorsites.lk", { kind: "app" }],
    ["kavindu-maths.tutorsites.lk", { kind: "subdomain", slug: "kavindu-maths" }],
    ["www.kavindumaths.lk", { kind: "custom", domain: "www.kavindumaths.lk" }],
    ["kavindumaths.lk", { kind: "custom", domain: "kavindumaths.lk" }],
    ["eviltutorsites.lk", { kind: "custom", domain: "eviltutorsites.lk" }],
    ["localhost", { kind: "invalid" }],
    ["bad_host.lk", { kind: "invalid" }],
  ])("%s", (host, expected) => {
    expect(classifyHost(host, platform)).toEqual(expected);
  });
});

describe("classifyHost: preview deployments", () => {
  it.each([
    ["lms-git-feat-tecla.vercel.app", { kind: "preview" }],
    ["tutorsites-abc123.vercel.app", { kind: "preview" }],
    ["vercel.app", { kind: "custom", domain: "vercel.app" }],
    ["192.168.1.10", { kind: "invalid" }],
  ])("%s", (host, expected) => {
    expect(classifyHost(host, "tutorsites.lk")).toEqual(expected);
  });
});

describe("site params and the /s/{slug} path fallback", () => {
  it("encodes the fallback in the [site] param and parses it back", () => {
    expect(encodeSiteParam("kavindu-maths", false)).toBe("kavindu-maths");
    expect(encodeSiteParam("kavindu-maths", true)).toBe("~kavindu-maths");
    expect(parseSiteParam("kavindu-maths")).toEqual({ slug: "kavindu-maths", basePath: "" });
    expect(parseSiteParam("~kavindu-maths")).toEqual({ slug: "kavindu-maths", basePath: "/s/kavindu-maths" });
    expect(parseSiteParam("%7Ekavindu-maths")).toEqual({ slug: "kavindu-maths", basePath: "/s/kavindu-maths" });
  });

  it("matches /s/{slug} paths only", () => {
    expect(matchPathFallback("/s/kavindu-maths")).toEqual({ slug: "kavindu-maths", rest: "/" });
    expect(matchPathFallback("/s/kavindu-maths/si/posts/x")).toEqual({ slug: "kavindu-maths", rest: "/si/posts/x" });
    expect(matchPathFallback("/s/")).toBeNull();
    expect(matchPathFallback("/sites/kavindu-maths")).toBeNull();
    expect(matchPathFallback("/s/Bad_Slug")).toBeNull();
  });

  it("prefixes internal links with the base path", () => {
    expect(withBasePath("", "/")).toBe("/");
    expect(withBasePath("", "/si/posts/x")).toBe("/si/posts/x");
    expect(withBasePath("/s/k", "/")).toBe("/s/k");
    expect(withBasePath("/s/k", "/si")).toBe("/s/k/si");
  });

  it("rewrites with the encoded param", () => {
    expect(sitePath("~kavindu", "/si/classes/x")).toBe("/sites/~kavindu/si/classes/x");
  });
});

describe("isDomainName", () => {
  it.each([
    ["kavindumaths.lk", true],
    ["maths.kavindu.edu.lk", true],
    ["xn--4dbrk0ce.lk", true],
    ["localhost", false],
    ["10.0.0.1", false],
    ["bad_label.lk", false],
    [`${"a".repeat(64)}.lk`, false],
  ])("%s -> %s", (domain, ok) => {
    expect(isDomainName(domain)).toBe(ok);
  });
});
