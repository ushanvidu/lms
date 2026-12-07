import { describe, expect, it } from "vitest";
import { canonicalSiteOrigin, customDomainOrigin, decideSiteRoute, type SiteHostRecord, type SiteRequest } from "@/lib/tenancy/route";

const PROD = "tutorsites.lk";
const DEV = "localhost:3000";

const site = (over: Partial<SiteHostRecord> = {}): SiteHostRecord => ({
  slug: "kavindu-maths",
  status: "ACTIVE",
  published: true,
  customDomain: null,
  domainStatus: "NONE",
  ...over,
});
const req = (over: Partial<SiteRequest> = {}): SiteRequest => ({ via: "subdomain", host: "", pathname: "/", search: "", method: "GET", ...over });
const verified = site({ customDomain: "kavindumaths.lk", domainStatus: "VERIFIED" });

describe("decideSiteRoute", () => {
  it("404s unknown, draft and unpublished sites; 503s suspended ones", () => {
    expect(decideSiteRoute(req(), null, PROD)).toEqual({ action: "not-found" });
    expect(decideSiteRoute(req(), site({ status: "DRAFT" }), PROD)).toEqual({ action: "not-found" });
    expect(decideSiteRoute(req(), site({ published: false }), PROD)).toEqual({ action: "not-found" });
    expect(decideSiteRoute(req(), site({ status: "SUSPENDED" }), PROD)).toEqual({ action: "unavailable" });
    // Suspension wins over a verified domain: no redirect to a site that is down.
    expect(decideSiteRoute(req(), { ...verified, status: "SUSPENDED" }, PROD)).toEqual({ action: "unavailable" });
  });

  it("serves the draft to a dashboard preview on the subdomain, whatever the status", () => {
    const draft = { action: "rewrite", pathname: "/sites/kavindu-maths/si" };
    for (const s of [site({ status: "DRAFT", published: false }), site({ status: "SUSPENDED" }), verified]) {
      expect(decideSiteRoute(req({ pathname: "/si", preview: true }), s, PROD)).toEqual(draft);
    }
    // The preview flag only counts on the subdomain (where the cookie lives).
    expect(decideSiteRoute(req({ via: "custom", host: "kavindumaths.lk", preview: true }), site({ status: "DRAFT" }), PROD)).toEqual({ action: "not-found" });
  });

  it("rewrites a subdomain request to the site route", () => {
    expect(decideSiteRoute(req({ pathname: "/si/posts/x" }), site(), PROD)).toEqual({ action: "rewrite", pathname: "/sites/kavindu-maths/si/posts/x" });
  });

  it("301s the subdomain to a verified custom domain, keeping path and query", () => {
    expect(decideSiteRoute(req({ pathname: "/classes/a", search: "?utm=wa" }), verified, PROD)).toEqual({
      action: "redirect",
      location: "https://kavindumaths.lk/classes/a?utm=wa",
      status: 301,
    });
    // Form posts keep their method and body.
    expect(decideSiteRoute(req({ method: "POST" }), verified, PROD)).toMatchObject({ status: 308 });
    // Pending domains don't take over yet.
    expect(decideSiteRoute(req(), { ...verified, domainStatus: "PENDING" }, PROD)).toMatchObject({ action: "rewrite" });
  });

  it("serves a verified custom domain and 301s its www/apex twin", () => {
    expect(decideSiteRoute(req({ via: "custom", host: "kavindumaths.lk" }), verified, PROD)).toEqual({ action: "rewrite", pathname: "/sites/kavindu-maths/default" });
    expect(decideSiteRoute(req({ via: "custom", host: "www.kavindumaths.lk", pathname: "/si" }), verified, PROD)).toEqual({
      action: "redirect",
      location: "https://kavindumaths.lk/si",
      status: 301,
    });
  });

  it("does not serve a custom domain before it is verified", () => {
    for (const domainStatus of ["PENDING", "FAILED", "NONE"] as const) {
      expect(decideSiteRoute(req({ via: "custom", host: "kavindumaths.lk" }), { ...verified, domainStatus }, PROD)).toEqual({ action: "not-found" });
    }
  });

  it("serves /s/{slug} with the fallback on, and redirects to the canonical origin with it off", () => {
    expect(decideSiteRoute(req({ via: "path", pathname: "/si", pathFallbackEnabled: true }), site(), DEV)).toEqual({ action: "rewrite", pathname: "/sites/~kavindu-maths/si" });
    expect(decideSiteRoute(req({ via: "path", pathname: "/posts/x", pathFallbackEnabled: false }), site(), PROD)).toEqual({
      action: "redirect",
      location: "https://kavindu-maths.tutorsites.lk/posts/x",
      status: 308,
    });
    expect(decideSiteRoute(req({ via: "path", pathFallbackEnabled: false }), verified, PROD)).toMatchObject({ location: "https://kavindumaths.lk/" });
  });
});

describe("origins", () => {
  it("uses https in production and the platform port over http in dev", () => {
    expect(customDomainOrigin("kavindumaths.lk", PROD)).toBe("https://kavindumaths.lk");
    expect(customDomainOrigin("kavindumaths.test", DEV)).toBe("http://kavindumaths.test:3000");
    expect(canonicalSiteOrigin(site(), PROD)).toBe("https://kavindu-maths.tutorsites.lk");
    expect(canonicalSiteOrigin(verified, PROD)).toBe("https://kavindumaths.lk");
  });
});
