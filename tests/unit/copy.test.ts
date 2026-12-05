import { describe, expect, it } from "vitest";
import { COPY, COPY_KEYS, createCopy, placeholdersOf } from "@/lib/i18n/copy";
import { LOCALES } from "@/lib/i18n/locales";
import { copyOverridesSchema } from "@/lib/validation/copy";

describe("COPY dictionary", () => {
  it("has non-empty text for every key in every locale", () => {
    for (const key of COPY_KEYS) for (const locale of LOCALES) expect(COPY[key][locale].trim(), `${key}.${locale}`).not.toBe("");
  });

  it("uses the same placeholders in every locale", () => {
    for (const key of COPY_KEYS) {
      const en = placeholdersOf(COPY[key].en).sort();
      for (const locale of LOCALES) expect(placeholdersOf(COPY[key][locale]).sort(), `${key}.${locale}`).toEqual(en);
    }
  });
});

describe("createCopy", () => {
  it("fills placeholders", () => {
    expect(createCopy("en")("class.seatsLeft", { count: 12 })).toBe("12 seats left");
    expect(createCopy("si")("class.seatsLeft", { count: 12 })).toBe("ආසන 12ක් ඉතිරියි");
  });

  it("prefers the teacher's override for the page's language", () => {
    const t = createCopy("en", { "cta.enrol": { en: "Register now", si: "දැන්ම ලියාපදිංචි වන්න" } });
    expect(t("cta.enrol")).toBe("Register now");
    expect(t("cta.call")).toBe("Call");
    expect(createCopy("ta", { "cta.enrol": { en: "Register now" } })("cta.enrol")).toBe(COPY["cta.enrol"].ta);
  });

  it("lets an override be in any script, e.g. English text on the Sinhala page", () => {
    expect(createCopy("si", { "classes.title": { si: "Find your class" } })("classes.title")).toBe("Find your class");
  });
});

describe("copyOverridesSchema", () => {
  it("accepts known keys with any language text", () => {
    const r = copyOverridesSchema.safeParse({ "cta.enrol": { en: "Book now", ta: "இப்போதே பதிவு செய்க" }, "class.seatsLeft": { en: "Hurry, {count} places left" } });
    expect(r.success).toBe(true);
  });

  it("allows dropping a placeholder", () => {
    expect(copyOverridesSchema.safeParse({ "class.seatsLeft": { en: "Few places left" } }).success).toBe(true);
  });

  it("rejects unknown keys, unknown placeholders, empty and over-long text", () => {
    expect(copyOverridesSchema.safeParse({ "nav.unknown": { en: "x" } }).success).toBe(false);
    expect(copyOverridesSchema.safeParse({ "class.seatsLeft": { en: "{seats} left" } }).success).toBe(false);
    expect(copyOverridesSchema.safeParse({ "cta.enrol": { en: "   " } }).success).toBe(false);
    expect(copyOverridesSchema.safeParse({ "cta.enrol": { en: "x".repeat(201) } }).success).toBe(false);
    expect(copyOverridesSchema.safeParse({ "cta.enrol": { fr: "Inscrire" } }).success).toBe(false);
  });
});
