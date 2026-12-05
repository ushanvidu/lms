import { describe, expect, it } from "vitest";
import {
  lkPhoneSchema,
  localizedRequiring,
  localizedSchema,
  scheduleSchema,
  slugSchema,
  statsSchema,
  tokenOverridesSchema,
} from "@/lib/validation/common";
import { pickLocalized } from "@/lib/i18n/localized";

describe("localized text", () => {
  it("needs at least one language and no unknown keys", () => {
    expect(localizedSchema.safeParse({ si: "සංයුක්ත ගණිතය" }).success).toBe(true);
    expect(localizedSchema.safeParse({}).success).toBe(false);
    expect(localizedSchema.safeParse({ en: "  " }).success).toBe(false);
    expect(localizedSchema.safeParse({ en: "Maths", fr: "Maths" }).success).toBe(false);
  });

  it("can require the site's default locale", () => {
    expect(localizedRequiring(["si"]).safeParse({ en: "Maths" }).success).toBe(false);
    expect(localizedRequiring(["si"]).safeParse({ si: "ගණිතය" }).success).toBe(true);
  });

  it("picks the locale, then the fallback, then any value", () => {
    const v = { en: "Combined Mathematics", si: "සංයුක්ත ගණිතය" };
    expect(pickLocalized(v, "si")).toBe("සංයුක්ත ගණිතය");
    expect(pickLocalized(v, "ta")).toBe("Combined Mathematics");
    expect(pickLocalized({ si: "ගණිතය" }, "en", "en")).toBe("ගණිතය");
    expect(pickLocalized(null, "en")).toBe("");
  });
});

describe("site slug", () => {
  it.each(["kavindu-maths", "abc", "grade5-kandy"])("accepts %s", (s) => expect(slugSchema.safeParse(s).success).toBe(true));
  it.each(["ab", "app", "www", "-maths", "maths-", "ma--ths", "maths_kandy", "a".repeat(41)])("rejects %s", (s) =>
    expect(slugSchema.safeParse(s).success).toBe(false),
  );
  it("lowercases", () => expect(slugSchema.parse("Kavindu-Maths")).toBe("kavindu-maths"));
});

describe("Sri Lankan phone numbers", () => {
  it.each([
    ["077 123 4567", "+94771234567"],
    ["0771234567", "+94771234567"],
    ["94771234567", "+94771234567"],
    ["+94 (77) 123-4567", "+94771234567"],
  ])("normalises %s", (input, expected) => expect(lkPhoneSchema.parse(input)).toBe(expected));
  it.each(["12345", "+447700900123", "077123456"])("rejects %s", (s) => expect(lkPhoneSchema.safeParse(s).success).toBe(false));
});

describe("class schedule", () => {
  it("accepts weekly slots and rejects bad times", () => {
    expect(scheduleSchema.safeParse([{ day: 6, start: "08:00", end: "12:00" }]).success).toBe(true);
    expect(scheduleSchema.safeParse([{ day: 7, start: "08:00", end: "12:00" }]).success).toBe(false);
    expect(scheduleSchema.safeParse([{ day: 1, start: "8:00", end: "12:00" }]).success).toBe(false);
    expect(scheduleSchema.safeParse([{ day: 1, start: "12:00", end: "08:00" }]).success).toBe(false);
  });
});

describe("theme and stats", () => {
  it("only allows a 6-digit hex accent", () => {
    expect(tokenOverridesSchema.safeParse({ accent: "#1f3a5f" }).success).toBe(true);
    expect(tokenOverridesSchema.safeParse({ accent: "red" }).success).toBe(false);
    expect(tokenOverridesSchema.safeParse({ background: "#000000" }).success).toBe(false);
  });
  it("caps counters at 6 and requires a label", () => {
    expect(statsSchema.safeParse([{ value: 9000, suffix: "+", label: { en: "students" } }]).success).toBe(true);
    expect(statsSchema.safeParse([{ value: 9000 }]).success).toBe(false);
  });
});
