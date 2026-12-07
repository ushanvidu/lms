import { describe, expect, it } from "vitest";
import { MAX_SKEW_S, SIGNATURE_HEADERS, signLmsRequest, verifyLmsRequest } from "@/lib/lms/signature";
import { provisionSchema, wantedSlug, webhookSchema } from "@/lib/validation/lms";
import { classFromLms, liveUpdateFromLms } from "@/lib/lms/map";
import { mockLmsAdapter } from "@/lib/lms/mock";
import { lmsLinks } from "@/lib/lms/links-core";
import { PLANS, planFor, publishablePreset, themeAllowed } from "@/lib/plans";
import { lmsBilling } from "@/lib/payments";
import { safeNext } from "@/lib/auth/next-path";
import { dashboardSignInRedirect } from "@/lib/auth/guard";
import { colomboDay, countablePageView } from "@/lib/analytics/page-view";
import { describePath, lastDays } from "@/lib/analytics/report";
import type { LmsClass } from "@/lib/lms/types";

const SECRET = "s".repeat(40);
const NONCE = "abcdefghijklmnop1234";
const NOW = 1_800_000_000;

describe("LMS request signatures", () => {
  const body = JSON.stringify({ events: [] });
  const signed = (overrides: Record<string, string> = {}) => new Headers({ ...signLmsRequest(body, SECRET, NOW, NONCE), ...overrides });

  it("accepts a correctly signed request and returns its nonce", () => {
    expect(verifyLmsRequest(signed(), body, SECRET, NOW)).toEqual({ ok: true, nonce: NONCE });
    expect(verifyLmsRequest(signed(), body, SECRET, NOW + MAX_SKEW_S)).toEqual({ ok: true, nonce: NONCE });
  });

  it("refuses everything when no secret is configured", () => {
    expect(verifyLmsRequest(signed(), body, undefined, NOW)).toEqual({ ok: false, reason: "not-configured" });
    expect(verifyLmsRequest(signed(), body, "", NOW)).toEqual({ ok: false, reason: "not-configured" });
  });

  it("rejects a tampered body, a wrong secret and a malformed signature", () => {
    expect(verifyLmsRequest(signed(), body.replace("[]", "[1]"), SECRET, NOW)).toEqual({ ok: false, reason: "bad-signature" });
    expect(verifyLmsRequest(signed(), body, "t".repeat(40), NOW)).toEqual({ ok: false, reason: "bad-signature" });
    expect(verifyLmsRequest(signed({ [SIGNATURE_HEADERS.signature]: "sha256=abc" }), body, SECRET, NOW)).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("rejects a changed timestamp or nonce (both are signed)", () => {
    expect(verifyLmsRequest(signed({ [SIGNATURE_HEADERS.timestamp]: String(NOW + 1) }), body, SECRET, NOW)).toEqual({ ok: false, reason: "bad-signature" });
    expect(verifyLmsRequest(signed({ [SIGNATURE_HEADERS.nonce]: "zzzzzzzzzzzzzzzzzzzz" }), body, SECRET, NOW)).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("rejects stale or future timestamps, missing headers and bad nonces", () => {
    expect(verifyLmsRequest(signed(), body, SECRET, NOW + MAX_SKEW_S + 1)).toEqual({ ok: false, reason: "stale" });
    expect(verifyLmsRequest(signed(), body, SECRET, NOW - MAX_SKEW_S - 1)).toEqual({ ok: false, reason: "stale" });
    expect(verifyLmsRequest(new Headers(), body, SECRET, NOW)).toEqual({ ok: false, reason: "missing" });
    expect(verifyLmsRequest(signed({ [SIGNATURE_HEADERS.nonce]: "short" }), body, SECRET, NOW)).toEqual({ ok: false, reason: "bad-nonce" });
  });
});

describe("LMS payloads", () => {
  const valid = { externalId: "T-1001", name: "Sample Teacher", email: "Sample.Teacher@Example.com ", plan: "PRO" };

  it("parses a provision payload, lowercasing the email and defaulting the language", () => {
    expect(provisionSchema.parse(valid)).toEqual({ ...valid, email: "sample.teacher@example.com", locale: "en" });
  });

  it("normalises the phone number and rejects bad input", () => {
    expect(provisionSchema.parse({ ...valid, phone: "077 123 4567" }).phone).toBe("+94771234567");
    expect(provisionSchema.safeParse({ ...valid, plan: "GOLD" }).success).toBe(false);
    expect(provisionSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
    expect(provisionSchema.safeParse({ ...valid, externalId: "has space" }).success).toBe(false);
  });

  it("keeps a wanted slug only when it is a valid, unreserved address", () => {
    expect(wantedSlug("kamal-physics")).toBe("kamal-physics");
    expect(wantedSlug("app")).toBeNull();
    expect(wantedSlug("Not A Slug")).toBeNull();
    expect(wantedSlug(undefined)).toBeNull();
  });

  it("parses webhook events by type and limits the batch", () => {
    const events = [
      { type: "class.updated", teacherExternalId: "T-1", lmsClassId: "C-1", seatsLeft: 3, status: "OPEN" },
      { type: "class.removed", teacherExternalId: "T-1", lmsClassId: "C-2" },
      { type: "plan.changed", teacherExternalId: "T-1", plan: "BASIC" },
    ];
    expect(webhookSchema.parse({ events }).events).toHaveLength(3);
    expect(webhookSchema.safeParse({ events: [] }).success).toBe(false);
    expect(webhookSchema.safeParse({ events: [{ type: "class.updated", teacherExternalId: "T-1", lmsClassId: "C-1", seatsLeft: -1 }] }).success).toBe(false);
    expect(webhookSchema.safeParse({ events: [{ type: "site.deleted", teacherExternalId: "T-1" }] }).success).toBe(false);
  });
});

describe("LMS class mapping", () => {
  const lmsClass: LmsClass = {
    id: "C-77",
    subject: "Physics",
    batch: "2027 A/L",
    medium: "SI",
    mode: "PHYSICAL",
    type: "THEORY",
    schedule: [{ day: 6, start: "08:00", end: "12:00" }],
    startDate: "2027-01-10",
    feeLkr: 3000,
    seatsTotal: 60,
    seatsLeft: 10,
    status: "OPEN",
  };

  it("imports a class as a linked DRAFT with English text and a unique slug", () => {
    const row = classFromLms(lmsClass, new Set(["physics-2027-a-l"]));
    expect(row).toMatchObject({ slug: "physics-2027-a-l-2", status: "DRAFT", lmsClassId: "C-77", subject: { en: "Physics" }, seatsLeft: 10 });
    expect(row.startDate?.toISOString()).toBe("2027-01-09T18:30:00.000Z");
  });

  it("updates only what changed, and never the status of a draft", () => {
    const open = { status: "OPEN" as const, seatsTotal: 60, seatsLeft: 10 };
    expect(liveUpdateFromLms(open, { seatsTotal: 60, seatsLeft: 10, status: "OPEN" })).toEqual({});
    expect(liveUpdateFromLms(open, { seatsLeft: 0, status: "FULL" })).toEqual({ seatsLeft: 0, status: "FULL" });
    expect(liveUpdateFromLms(open, { seatsLeft: null })).toEqual({ seatsLeft: null });
    expect(liveUpdateFromLms({ ...open, status: "DRAFT" }, { seatsLeft: 2, status: "CLOSED" })).toEqual({ seatsLeft: 2 });
  });
});

describe("LMS adapters", () => {
  it("builds login and enrol links only with a base URL", () => {
    const links = lmsLinks("https://lms.example.com");
    expect(links.getLoginUrl()).toBe("https://lms.example.com/login");
    expect(links.getEnrollUrl("C 1/2")).toBe("https://lms.example.com/enrol/C%201%2F2");
    expect(lmsLinks(undefined).getLoginUrl()).toBeNull();
    expect(lmsLinks(undefined).getEnrollUrl("C-1")).toBeNull();
  });

  it("returns fictional sample classes in development only", async () => {
    const dev = await mockLmsAdapter(undefined, "development").listClasses("T-1");
    expect(dev).toHaveLength(2);
    expect(dev.every((c) => c.batch.includes("(sample)"))).toBe(true);
    expect(await mockLmsAdapter(undefined, "production").listClasses("T-1")).toEqual([]);
  });
});

describe("plans", () => {
  it("gives Pro everything Basic has, and more", () => {
    expect(PLANS.BASIC.themes.every((t) => PLANS.PRO.themes.includes(t))).toBe(true);
    expect(PLANS.BASIC).toMatchObject({ customDomain: false, poweredByLink: true, gatedResources: false, analytics: false });
    expect(PLANS.PRO).toMatchObject({ customDomain: true, poweredByLink: false, gatedResources: true, analytics: true });
    expect(planFor((p) => p.analytics)).toBe("PRO");
    expect(planFor((p) => p.themes.includes("SCHOLAR"))).toBe("BASIC");
  });

  it("publishes a Basic site on a Pro theme in the first Basic theme", () => {
    expect(themeAllowed("BASIC", "CHALKBOARD")).toBe(false);
    expect(publishablePreset("BASIC", "CHALKBOARD")).toBe("SCHOLAR");
    expect(publishablePreset("BASIC", "BRIGHT_MINDS")).toBe("BRIGHT_MINDS");
    expect(publishablePreset("PRO", "EXAM_PRO")).toBe("EXAM_PRO");
  });

  it("sends upgrades to the LMS billing page when there is one", () => {
    expect(lmsBilling("https://lms.example.com").upgradeUrl({ externalId: "T 1", plan: "BASIC" }, "PRO")).toBe("https://lms.example.com/billing/upgrade?plan=pro&teacher=T+1");
    expect(lmsBilling("https://lms.example.com").upgradeUrl({ externalId: null, plan: "BASIC" }, "PRO")).toBe("https://lms.example.com/billing/upgrade?plan=pro");
    expect(lmsBilling("https://lms.example.com").upgradeUrl({ externalId: "T1", plan: "PRO" }, "PRO")).toBeNull();
    expect(lmsBilling(undefined).upgradeUrl({ externalId: "T1", plan: "BASIC" }, "PRO")).toBeNull();
  });
});

describe("one-click sign-in", () => {
  it("lets the welcome page through signed out", () => {
    expect(dashboardSignInRedirect("/welcome", "GET", false)).toBeNull();
  });

  it("only continues to dashboard site pages", () => {
    expect(safeNext("/sites/cm123456789/classes")).toBe("/sites/cm123456789/classes");
    expect(safeNext("/sites/cm123456789")).toBe("/sites/cm123456789");
    expect(safeNext("//evil.example.com")).toBe("/");
    expect(safeNext("https://evil.example.com/sites/cm123456789")).toBe("/");
    expect(safeNext("/sites/cm123456789/../../x")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });
});

describe("page-view counting", () => {
  const browser = (extra: Record<string, string> = {}) => new Headers({ "user-agent": "Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile", "sec-fetch-dest": "document", ...extra });

  it("counts page loads and in-site navigations", () => {
    expect(countablePageView("GET", "/", browser())).toBe("/");
    expect(countablePageView("GET", "/si/classes/x/", browser())).toBe("/si/classes/x");
    expect(countablePageView("GET", "/posts/a", browser({ "sec-fetch-dest": "empty", rsc: "1" }))).toBe("/posts/a");
  });

  it("skips prefetches, bots, link previews, files and non-GETs", () => {
    expect(countablePageView("GET", "/", browser({ "next-router-prefetch": "1", rsc: "1", "sec-fetch-dest": "empty" }))).toBeNull();
    expect(countablePageView("GET", "/", browser({ "sec-purpose": "prefetch;prerender" }))).toBeNull();
    expect(countablePageView("GET", "/", browser({ "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" }))).toBeNull();
    expect(countablePageView("GET", "/", browser({ "user-agent": "WhatsApp/2.24" }))).toBeNull();
    expect(countablePageView("GET", "/", browser({ "user-agent": "node" }))).toBeNull();
    expect(countablePageView("GET", "/", new Headers({ "sec-fetch-dest": "document" }))).toBeNull();
    expect(countablePageView("GET", "/robots.txt", browser())).toBeNull();
    expect(countablePageView("GET", "/og", browser())).toBeNull();
    expect(countablePageView("GET", "/", browser({ "sec-fetch-dest": "image" }))).toBeNull();
    expect(countablePageView("POST", "/", browser())).toBeNull();
  });

  it("uses the Sri Lanka calendar day", () => {
    expect(colomboDay(new Date("2026-12-07T18:29:00Z"))).toBe("2026-12-07");
    expect(colomboDay(new Date("2026-12-07T18:30:00Z"))).toBe("2026-12-08");
  });

  it("lists the report days and names pages", () => {
    expect(lastDays("2026-03-02", 3)).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);
    expect(describePath("/")).toBe("Home page");
    expect(describePath("/si")).toBe("Home page (Sinhala)");
    expect(describePath("/ta/classes/al-2027")).toBe("Class: al-2027 (Tamil)");
    expect(describePath("/posts/news")).toBe("Post: news");
    expect(describePath("/something/else/deep")).toBe("/something/else/deep");
  });
});
