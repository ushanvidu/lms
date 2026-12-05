import { describe, expect, it } from "vitest";
import { AA_LARGE, contrastRatio, type Hex } from "@/lib/theme/color";
import { FONT_PAIRS } from "@/lib/theme/font-pairs";
import { PRESETS } from "@/lib/theme/presets";
import { failingChecks, resolveTheme, themeCssVars, themeDataAttributes } from "@/lib/theme/resolve";
import { THEME_IDS } from "@/lib/theme/tokens";
import { tokenOverridesSchema } from "@/lib/validation/common";

// Deterministic pseudo-random colours (no flaky tests).
function* colours(seed: number, count: number): Generator<Hex> {
  let x = seed;
  for (let i = 0; i < count; i++) {
    x = (x * 1103515245 + 12345) % 2 ** 31;
    yield `#${(x % 0xffffff).toString(16).padStart(6, "0").toUpperCase()}` as Hex;
  }
}

describe("presets", () => {
  it("has four presets with three colourways each", () => {
    expect(THEME_IDS).toHaveLength(4);
    for (const id of THEME_IDS) expect(PRESETS[id].colorways.length).toBeGreaterThanOrEqual(3);
  });

  it.each(THEME_IDS.flatMap((id) => PRESETS[id].colorways.map((cw) => [id, cw.id] as const)))(
    "%s / %s passes every WCAG AA check",
    (preset, colorway) => {
      const theme = resolveTheme({ preset, colorway });
      expect(theme.colorwayId).toBe(colorway);
      expect(failingChecks(theme.colors)).toEqual([]);
      expect(theme.warnings).toEqual([]);
    },
  );

  it("uses the Claude Design tokens for Scholar navy-gold", () => {
    const c = PRESETS.scholar.colorways[0].colors;
    expect(c.bg).toBe("#FBF7EE");
    expect(c.text).toBe("#13203B");
    expect(c.accent).toBe("#D4AF55");
  });
});

describe("resolveTheme", () => {
  it("falls back to the first colourway for unknown ids", () => {
    expect(resolveTheme({ preset: "scholar", colorway: "nope" }).colorwayId).toBe(PRESETS.scholar.colorways[0].id);
  });

  it("uses the preset's font pair unless one is chosen", () => {
    expect(resolveTheme({ preset: "chalkboard" }).fontPair.id).toBe("handwritten");
    expect(resolveTheme({ preset: "chalkboard", fontPair: "classic" }).fontPair.id).toBe("classic");
  });

  it.each(THEME_IDS)("custom colourways on %s keep every text pair AA for any colours", (preset) => {
    const accents = [...colours(7, 40)];
    let i = 0;
    for (const primary of colours(preset.length * 101, 40)) {
      const theme = resolveTheme({ preset, colorway: "custom", primary, accent: accents[i++] });
      expect(theme.colorwayId).toBe("custom");
      expect(failingChecks(theme.colors), `${primary} / ${accents[i - 1]}`).toEqual([]);
    }
  });

  it.each(THEME_IDS)("any accent override on %s keeps readable button text", (preset) => {
    for (const accent of colours(preset.length * 13, 60)) {
      const theme = resolveTheme({ preset, accent });
      expect(contrastRatio(theme.colors.onAccent, theme.colors.accent)).toBeGreaterThanOrEqual(4.5);
      const blends = contrastRatio(theme.colors.accent, theme.colors.bg) < AA_LARGE;
      expect(theme.warnings.some((w) => w.code === "accent-visibility")).toBe(blends);
      // a blending accent gets a contrasting outline instead
      const border = themeCssVars(theme)["--tp-color-accent-border"];
      expect(contrastRatio(border, theme.colors.bg) >= AA_LARGE || !blends).toBe(true);
    }
  });

  it("warns when a light custom primary had to be darkened", () => {
    const theme = resolveTheme({ preset: "bright-minds", colorway: "custom", primary: "#FFD400", accent: "#00A3FF" });
    expect(theme.warnings.map((w) => w.code)).toContain("primary-adjusted");
  });
});

describe("css output", () => {
  it("emits --tp-* variables and data attributes", () => {
    const theme = resolveTheme({ preset: "exam-pro" });
    const vars = themeCssVars(theme);
    expect(vars["--tp-color-bg"]).toBe(theme.colors.bg);
    expect(vars["--tp-font-heading"]).toBe(FONT_PAIRS.condensed.heading);
    expect(Object.keys(vars).every((k) => k.startsWith("--tp-"))).toBe(true);
    expect(themeDataAttributes(theme)).toMatchObject({ "data-theme": "exam-pro", "data-decor": "marker", "data-mode": "dark" });
  });

  it("every font stack covers Sinhala and Tamil", () => {
    for (const pair of Object.values(FONT_PAIRS)) {
      for (const stack of [pair.heading, pair.body]) {
        expect(stack).toMatch(/sinhala|yaldevi|gemunu/);
        expect(stack).toMatch(/tamil|kavivanar|baloo|catamaran/);
      }
    }
  });
});

describe("tokenOverridesSchema", () => {
  it("accepts colourway, primary and accent", () => {
    expect(tokenOverridesSchema.safeParse({ colorway: "maroon-gold", accent: "#AABBCC" }).success).toBe(true);
    expect(tokenOverridesSchema.safeParse({}).success).toBe(true);
  });
  it("requires primary for a custom colourway and rejects unknown keys", () => {
    expect(tokenOverridesSchema.safeParse({ colorway: "custom" }).success).toBe(false);
    expect(tokenOverridesSchema.safeParse({ colorway: "custom", primary: "#112233" }).success).toBe(true);
    expect(tokenOverridesSchema.safeParse({ background: "#000000" }).success).toBe(false);
    expect(tokenOverridesSchema.safeParse({ accent: "red" }).success).toBe(false);
  });
});
