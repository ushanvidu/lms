import { describe, expect, it } from "vitest";
import { classifyHost } from "@/lib/tenancy/host";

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
