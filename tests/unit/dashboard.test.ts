import { describe, expect, it } from "vitest";
import { z } from "zod";
import { csvCell, toCsv } from "@/lib/dashboard/csv";
import { fieldErrorsOf } from "@/lib/dashboard/action-result";
import { pickText, toLocalizedForm, toLocalizedList } from "@/lib/dashboard/form-values";
import { slugify, uniqueSlug } from "@/lib/dashboard/slug";
import { draftHeadline } from "@/lib/content/headline";
import { SUBJECT_PRESETS } from "@/lib/content/subjects";
import { dashboardSignInRedirect } from "@/lib/auth/guard";
import { safePreviewPath, signPreview, verifyPreview } from "@/lib/preview/token";
import { colomboLocalToDate, dateToColomboLocal, onboardingSchema, postSchema, requiredText, youtubeId, type OnboardingInput } from "@/lib/validation/dashboard";
import { signInFormSchema, signUpSchema } from "@/lib/validation/auth";

const SECRET = "x".repeat(32);

describe("preview tokens", () => {
  const claim = { kind: "entry" as const, siteId: "site123456", slug: "kavindu-maths", exp: 2_000 };

  it("round-trips a valid token of the right kind", () => {
    expect(verifyPreview(signPreview(claim, SECRET), "entry", SECRET, 1_000)).toEqual(claim);
  });

  it("rejects expiry, wrong kind, wrong secret and tampering", () => {
    const token = signPreview(claim, SECRET);
    expect(verifyPreview(token, "entry", SECRET, 2_000)).toBeNull();
    expect(verifyPreview(token, "session", SECRET, 1_000)).toBeNull();
    expect(verifyPreview(token, "entry", "y".repeat(32), 1_000)).toBeNull();
    const [payload, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...claim, slug: "other-site" })).toString("base64url");
    expect(verifyPreview(`${forged}.${sig}`, "entry", SECRET, 1_000)).toBeNull();
    expect(verifyPreview(`${payload}.${sig}.x`, "entry", SECRET, 1_000)).toBeNull();
    expect(verifyPreview("", "entry", SECRET, 1_000)).toBeNull();
    expect(verifyPreview(null, "entry", SECRET, 1_000)).toBeNull();
  });

  it("only opens the site's own paths", () => {
    expect(safePreviewPath("/posts/exam-tips")).toBe("/posts/exam-tips");
    expect(safePreviewPath("/si")).toBe("/si");
    for (const bad of ["//evil.example", "https://evil.example", "/../etc", "posts", "/a b", "/\\evil", null, undefined, ""]) {
      expect(safePreviewPath(bad)).toBe("/");
    }
  });
});

describe("dashboard sign-in redirect", () => {
  it("sends signed-out page loads to /sign-in", () => {
    expect(dashboardSignInRedirect("/", "GET", false)).toBe("/sign-in");
    expect(dashboardSignInRedirect("/sites/abc/classes", "HEAD", false)).toBe("/sign-in");
  });

  it("lets sessions, the auth pages, assets and non-GET requests through", () => {
    expect(dashboardSignInRedirect("/", "GET", true)).toBeNull();
    expect(dashboardSignInRedirect("/sign-in", "GET", false)).toBeNull();
    expect(dashboardSignInRedirect("/sign-up", "GET", false)).toBeNull();
    expect(dashboardSignInRedirect("/robots.txt", "GET", false)).toBeNull();
    expect(dashboardSignInRedirect("/_next/static/chunk.js", "GET", false)).toBeNull();
    expect(dashboardSignInRedirect("/sites/abc", "POST", false)).toBeNull();
  });
});

describe("slugs", () => {
  it("slugify strips accents and symbols", () => {
    expect(slugify("Kavindu Jayasinghe")).toBe("kavindu-jayasinghe");
    expect(slugify("  Café — A/L 2027!  ")).toBe("cafe-a-l-2027");
    expect(slugify("ගණිතය")).toBe("");
    expect(slugify("a".repeat(80), 10)).toBe("a".repeat(10));
  });

  it("uniqueSlug numbers clashes and falls back for non-Latin titles", () => {
    expect(uniqueSlug("Past papers", new Set(), "resource")).toBe("past-papers");
    expect(uniqueSlug("Past papers", new Set(["past-papers", "past-papers-2"]), "resource")).toBe("past-papers-3");
    expect(uniqueSlug("ගණිතය", new Set(), "post")).toMatch(/^post-[a-z0-9]+$/);
  });
});

describe("draftHeadline", () => {
  const maths = SUBJECT_PRESETS.find((s) => s.name.en === "Mathematics")!.name;
  const physics = SUBJECT_PRESETS.find((s) => s.name.en === "Physics")!.name;

  it("builds an English headline with the subject highlighted", () => {
    expect(draftHeadline([maths, physics], ["AL"], { en: "Matara" }, ["en"])).toEqual({ en: "*Mathematics and Physics* classes for A/L in Matara" });
  });

  it("only writes a language when every part exists in it", () => {
    const out = draftHeadline([maths], ["AL"], { en: "Matara", si: "මාතර" }, ["en", "si", "ta"]);
    expect(out.en).toBeDefined();
    expect(out.si).toContain("මාතර");
    expect(out.si?.startsWith("*")).toBe(true);
    expect(out.ta).toBeUndefined();
  });
});

describe("form values", () => {
  it("toLocalizedForm keeps strings and fills gaps", () => {
    expect(toLocalizedForm({ en: "Hi", si: 3, xx: "no" })).toEqual({ en: "Hi", si: "", ta: "" });
    expect(toLocalizedForm(null)).toEqual({ en: "", si: "", ta: "" });
    expect(toLocalizedForm(["en"])).toEqual({ en: "", si: "", ta: "" });
    expect(toLocalizedList([{ ta: "வணக்கம்" }, "x"])).toEqual([{ en: "", si: "", ta: "வணக்கம்" }, { en: "", si: "", ta: "" }]);
  });

  it("pickText prefers the given language, then any", () => {
    expect(pickText({ en: "Maths", si: "ගණිතය" }, "si")).toBe("ගණිතය");
    expect(pickText({ ta: "கணிதம்" }, "si")).toBe("கணிதம்");
    expect(pickText(undefined)).toBe("");
  });

  it("fieldErrorsOf gives dotted paths, first message wins", () => {
    const schema = z.object({ name: requiredText("si"), items: z.array(z.string().min(2, "short")) });
    const r = schema.safeParse({ name: { en: "x" }, items: ["ok", "a"] });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrorsOf(r.error)).toEqual({ "name.si": "Required", "items.1": "short" });
  });
});

describe("dashboard schemas", () => {
  it("youtubeId understands the usual link shapes", () => {
    const id = "dQw4w9WgXcQ";
    for (const v of [id, `https://youtu.be/${id}`, `https://www.youtube.com/watch?v=${id}&t=3`, `https://m.youtube.com/shorts/${id}`, `https://www.youtube.com/embed/${id}`, `https://www.youtube.com/live/${id}`]) {
      expect(youtubeId(v)).toBe(id);
    }
    expect(youtubeId("https://vimeo.com/123")).toBeNull();
    expect(youtubeId("https://youtube.com/watch?v=short")).toBeNull();
  });

  it("requiredText needs the default language and drops empty tabs", () => {
    expect(requiredText("si").safeParse({ en: "Hello", si: "", ta: "" }).success).toBe(false);
    expect(requiredText("en").parse({ en: " Hello ", si: "", ta: "  " })).toEqual({ en: "Hello" });
  });

  it("Colombo times convert both ways (UTC+05:30, no DST)", () => {
    const d = colomboLocalToDate("2030-01-15T09:30");
    expect(d?.toISOString()).toBe("2030-01-15T04:00:00.000Z");
    expect(dateToColomboLocal(d!)).toBe("2030-01-15T09:30");
    expect(colomboLocalToDate("15/01/2030 09:30")).toBeNull();
  });

  it("a scheduled post needs a time", () => {
    const base = { slug: "", kind: "NEWS", title: { en: "Batch starts" }, excerpt: {}, body: {}, coverAssetId: null, publishAt: "" };
    expect(postSchema("en").safeParse({ ...base, status: "DRAFT" }).success).toBe(true);
    expect(postSchema("en").safeParse({ ...base, status: "SCHEDULED" }).success).toBe(false);
    expect(postSchema("en").safeParse({ ...base, status: "SCHEDULED", publishAt: "2030-01-15T09:30" }).success).toBe(true);
  });

  const onboarding: OnboardingInput = {
    slug: "kavindu-maths-2",
    defaultLocale: "si",
    enabledLocales: ["si", "en"],
    name: { en: "", si: "කවිඳු", ta: "" },
    subjects: [{ en: "Maths", si: "ගණිතය", ta: "" }],
    levels: ["AL"],
    town: { en: "", si: "මාතර", ta: "" },
    district: "Matara",
    preset: "SCHOLAR",
    colorway: "ivory-navy",
    whatsapp: "077 123 4567",
  };

  it("onboarding accepts a Sinhala-first teacher and normalises the phone", () => {
    const r = onboardingSchema.parse(onboarding);
    expect(r.whatsapp).toBe("+94771234567");
  });

  it("onboarding requires the main language and includes it in the site languages", () => {
    const r = onboardingSchema.safeParse({ ...onboarding, enabledLocales: ["en"], name: { en: "Kavindu", si: "", ta: "" } });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(fieldErrorsOf(r.error))).toEqual(expect.arrayContaining(["enabledLocales", "name.si"]));
    expect(onboardingSchema.safeParse({ ...onboarding, subjects: [] }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...onboarding, whatsapp: "12345" }).success).toBe(false);
  });
});

describe("auth forms", () => {
  it("sign-up needs a 10+ character password and a name", () => {
    expect(signUpSchema.safeParse({ name: "Kavindu", email: "k@example.com", password: "short" }).success).toBe(false);
    expect(signUpSchema.safeParse({ name: "", email: "k@example.com", password: "long-enough-1" }).success).toBe(false);
    expect(signUpSchema.parse({ name: "Kavindu", email: " K@Example.com ", password: "long-enough-1" }).email).toBe("k@example.com");
  });

  it("sign-in ignores the name", () => {
    expect(signInFormSchema.safeParse({ name: "", email: "k@example.com", password: "x" }).success).toBe(true);
  });
});

describe("leads CSV", () => {
  it("neutralises formulas but keeps phone numbers", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(csvCell("-1+1")).toBe(`"'-1+1"`);
    expect(csvCell("+94771234567")).toBe(`"+94771234567"`);
    expect(csvCell(null)).toBe(`""`);
  });

  it("starts with a BOM and uses CRLF", () => {
    expect(toCsv(["Name"], [["කවිඳු"]])).toBe('﻿"Name"\r\n"කවිඳු"\r\n');
  });
});
