import {
  AA_LARGE,
  AA_TEXT,
  contrastRatio,
  ensureContrast,
  hexToOklch,
  mix,
  mostReadable,
  oklchToHex,
  type Hex,
} from "@/lib/theme/color";
import { FONT_PAIRS, isFontPairId, type FontPair } from "@/lib/theme/font-pairs";
import { PRESETS } from "@/lib/theme/presets";
import type { ColorTokens, ThemeId, ThemePreset } from "@/lib/theme/tokens";
import { THEME_IDS } from "@/lib/theme/tokens";

export type ThemeChoice = {
  preset: ThemeId;
  /** A curated colourway id, or "custom" to build one from primary/accent. */
  colorway?: string;
  /** Teacher's own main colour (custom colourway). */
  primary?: string;
  /** Teacher's own call-to-action colour. Works with any colourway. */
  accent?: string;
  fontPair?: string | null;
};

export type ThemeWarning =
  | { code: "accent-adjusted"; message: string; from: Hex; to: Hex }
  | { code: "accent-visibility"; message: string; ratio: number }
  | { code: "primary-adjusted"; message: string; from: Hex; to: Hex };

export type ResolvedTheme = {
  preset: ThemePreset;
  colorwayId: string;
  colors: ColorTokens;
  fontPair: FontPair;
  warnings: ThemeWarning[];
};

const NEAR_BLACK: Hex = "#0B0D10";
const WHITE: Hex = "#FFFFFF";

// ---------------------------------------------------------------- contrast audit

export type ContrastCheck = { pair: string; ratio: number; min: number };

/** Every foreground/background pair the components use, with its minimum ratio. */
export function contrastChecks(c: ColorTokens): ContrastCheck[] {
  const check = (pair: string, fg: string, bg: string, min: number) => ({ pair, ratio: contrastRatio(fg, bg), min });
  return [
    check("text/bg", c.text, c.bg, AA_TEXT),
    check("text/surface", c.text, c.surface, AA_TEXT),
    check("text/surfaceAlt", c.text, c.surfaceAlt, AA_TEXT),
    check("muted/bg", c.muted, c.bg, AA_TEXT),
    check("muted/surface", c.muted, c.surface, AA_TEXT),
    check("muted/surfaceAlt", c.muted, c.surfaceAlt, AA_TEXT),
    check("onPrimary/primary", c.onPrimary, c.primary, AA_TEXT),
    check("onAccent/accent", c.onAccent, c.accent, AA_TEXT),
    check("onInverse/inverse", c.onInverse, c.inverse, AA_TEXT),
    check("mutedInverse/inverse", c.mutedInverse, c.inverse, AA_TEXT),
    check("primary/bg", c.primary, c.bg, AA_LARGE), // pressed chips, outlines
    check("ring/bg", c.ring, c.bg, AA_LARGE),
  ];
}

export function failingChecks(c: ColorTokens): ContrastCheck[] {
  return contrastChecks(c).filter((x) => x.ratio < x.min);
}

// ---------------------------------------------------------------- custom colourways

/**
 * Build a full matching colourway from the teacher's main colour (and optional accent).
 * Light presets get a soft tint of the accent hue as the page background and a deep version of
 * the main colour for text; dark presets get a deep board in the main colour's hue. Every text
 * pair is pushed to AA, keeping the hue so the palette still matches.
 */
export function deriveColorway(mode: "light" | "dark", primaryInput: string, accentInput: string): {
  colors: ColorTokens;
  warnings: ThemeWarning[];
} {
  const warnings: ThemeWarning[] = [];
  const p = hexToOklch(primaryInput);
  const a = hexToOklch(accentInput);
  const tintHue = a.c > 0.02 ? a.h : p.h;

  let colors: ColorTokens;
  if (mode === "light") {
    const bg = oklchToHex({ l: 0.985, c: 0.012, h: tintHue });
    const surface = oklchToHex({ l: 0.997, c: 0.006, h: tintHue });
    const surfaceAlt = oklchToHex({ l: 0.952, c: 0.02, h: tintHue });
    const backgrounds = [bg, surface, surfaceAlt];
    const text = ensureContrast(oklchToHex({ l: Math.min(p.l, 0.28), c: Math.min(p.c, 0.09), h: p.h }), backgrounds, 7);
    const muted = ensureContrast(oklchToHex({ l: 0.48, c: Math.min(p.c, 0.04), h: p.h }), backgrounds, AA_TEXT);

    // The main colour is used as a solid fill with light text on it.
    const primary = ensureContrast(primaryInput, bg, AA_TEXT);
    if (primary !== primaryInput.toUpperCase()) {
      warnings.push({ code: "primary-adjusted", message: "Your main colour was darkened so text on it stays readable.", from: primaryInput.toUpperCase() as Hex, to: primary });
    }
    const inverse = oklchToHex({ l: Math.min(0.24, p.l), c: Math.min(p.c, 0.07), h: p.h });
    colors = {
      bg,
      surface,
      surfaceAlt,
      text,
      muted,
      primary,
      onPrimary: mostReadable(primary, [bg, WHITE]).color,
      accent: accentInput.toUpperCase() as Hex,
      onAccent: mostReadable(accentInput, [text, NEAR_BLACK, WHITE]).color,
      inverse,
      onInverse: bg,
      mutedInverse: ensureContrast(oklchToHex({ l: 0.82, c: Math.min(p.c, 0.04), h: p.h }), inverse, AA_TEXT),
      ring: primary,
    };
  } else {
    const bg = oklchToHex({ l: 0.2, c: Math.min(p.c * 0.5, 0.035), h: p.h });
    const surface = oklchToHex({ l: 0.24, c: Math.min(p.c * 0.5, 0.035), h: p.h });
    const surfaceAlt = oklchToHex({ l: 0.27, c: Math.min(p.c * 0.5, 0.035), h: p.h });
    const backgrounds = [bg, surface, surfaceAlt];
    const text = ensureContrast(oklchToHex({ l: 0.96, c: 0.01, h: p.h }), backgrounds, 7);
    const muted = ensureContrast(oklchToHex({ l: 0.8, c: 0.02, h: p.h }), backgrounds, AA_TEXT);
    const inverse = text;
    colors = {
      bg,
      surface,
      surfaceAlt,
      text,
      muted,
      primary: text,
      onPrimary: bg,
      accent: accentInput.toUpperCase() as Hex,
      onAccent: mostReadable(accentInput, [bg, NEAR_BLACK, WHITE]).color,
      inverse,
      onInverse: bg,
      mutedInverse: ensureContrast(oklchToHex({ l: 0.45, c: 0.03, h: p.h }), inverse, AA_TEXT),
      ring: ensureContrast(accentInput, bg, AA_LARGE),
    };
  }
  return { colors, warnings };
}

/** Swap in the teacher's accent and pick readable text for it. Warns, never blocks. */
function applyAccent(colors: ColorTokens, accentInput: string, mode: "light" | "dark"): { colors: ColorTokens; warnings: ThemeWarning[] } {
  const chosen = accentInput.toUpperCase() as Hex;
  const textCandidates = [colors.text, colors.bg, NEAR_BLACK, WHITE] as const;
  const warnings: ThemeWarning[] = [];
  let accent = chosen;
  // Mid-tones (e.g. #D5481A) can't carry AA text in any colour. Keep the hue, move lightness
  // to the nearest shade that can, and tell the teacher (the dashboard shows both swatches).
  if (mostReadable(accent, textCandidates).ratio < AA_TEXT) {
    accent = suggestAccent(chosen, colors);
    warnings.push({
      code: "accent-adjusted",
      from: chosen,
      to: accent,
      message: `Button text on ${chosen} would be hard to read, so the site uses the closest readable shade, ${accent}.`,
    });
  }
  const onAccent = mostReadable(accent, textCandidates);
  const visibility = contrastRatio(accent, colors.bg);
  if (visibility < AA_LARGE) {
    warnings.push({
      code: "accent-visibility",
      ratio: visibility,
      message: `This colour blends into the page background (${visibility.toFixed(1)}:1, needs 3:1), so buttons get an outline.`,
    });
  }
  return {
    colors: {
      ...colors,
      accent,
      onAccent: onAccent.color,
      ring: mode === "dark" ? ensureContrast(accent, colors.bg, AA_LARGE) : colors.ring,
    },
    warnings,
  };
}

/** Suggest the nearest shade of `accent` that passes, for the dashboard's "use suggested" button. */
export function suggestAccent(accent: string, colors: ColorTokens): Hex {
  const lighter = ensureContrast(accent, NEAR_BLACK, AA_TEXT);
  const darker = ensureContrast(accent, WHITE, AA_TEXT);
  const distance = (x: string) => {
    const a = hexToOklch(accent);
    const b = hexToOklch(x);
    return Math.abs(a.l - b.l);
  };
  const candidates = [lighter, darker].filter((c) => contrastRatio(c, colors.bg) >= AA_LARGE);
  return (candidates.length ? candidates : [lighter, darker]).sort((x, y) => distance(x) - distance(y))[0];
}

// ---------------------------------------------------------------- resolve

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return value != null && (THEME_IDS as readonly string[]).includes(value);
}

export function resolveTheme(choice: ThemeChoice): ResolvedTheme {
  const preset = PRESETS[isThemeId(choice.preset) ? choice.preset : "scholar"];
  const fontPair = FONT_PAIRS[isFontPairId(choice.fontPair) ? choice.fontPair : preset.defaultFontPair];
  const curated = preset.colorways.find((c) => c.id === choice.colorway) ?? preset.colorways[0];

  if (choice.colorway === "custom" && choice.primary) {
    const accent = choice.accent ?? curated.colors.accent;
    const derived = deriveColorway(preset.mode, choice.primary, accent);
    const withAccent = applyAccent(derived.colors, accent, preset.mode);
    return { preset, colorwayId: "custom", colors: withAccent.colors, fontPair, warnings: [...derived.warnings, ...withAccent.warnings] };
  }

  if (choice.accent) {
    const withAccent = applyAccent(curated.colors, choice.accent, preset.mode);
    return { preset, colorwayId: curated.id, colors: withAccent.colors, fontPair, warnings: withAccent.warnings };
  }

  return { preset, colorwayId: curated.id, colors: curated.colors, fontPair, warnings: [] };
}

// ---------------------------------------------------------------- CSS variables

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/**
 * The resolved theme as CSS custom properties (set on the site root as a style attribute).
 * app/site.css maps them onto Tailwind utilities (bg-bg, text-ink, rounded-card, font-heading…).
 */
export function themeCssVars(theme: ResolvedTheme): Record<`--${string}`, string> {
  const { colors, preset, fontPair } = theme;
  const vars: Record<`--${string}`, string> = {};
  for (const [key, value] of Object.entries(colors)) vars[`--tp-color-${kebab(key)}`] = value;
  // Hover shade for the accent button: a little darker on light accents, lighter on dark ones.
  vars["--tp-color-accent-hover"] = mix(colors.accent, colors.onAccent, 0.12);
  // An accent that blends into the page gets a visible outline (WCAG 1.4.11, 3:1 for UI parts).
  vars["--tp-color-accent-border"] = contrastRatio(colors.accent, colors.bg) < AA_LARGE ? colors.onAccent : colors.accent;
  vars["--tp-radius-card"] = preset.shape.radiusCard;
  vars["--tp-radius-control"] = preset.shape.radiusControl;
  vars["--tp-radius-tag"] = preset.shape.radiusTag;
  vars["--tp-border-width"] = preset.shape.borderWidth;
  vars["--tp-border-style"] = preset.shape.borderStyle;
  vars["--tp-shadow-card"] = preset.shadow.card;
  vars["--tp-shadow-raised"] = preset.shadow.raised;
  vars["--tp-type-scale"] = String(preset.type.scale);
  vars["--tp-heading-weight"] = String(preset.type.headingWeight);
  vars["--tp-heading-tracking"] = preset.type.headingTracking;
  vars["--tp-heading-transform"] = preset.type.headingTransform;
  vars["--tp-duration-fast"] = preset.motion.fast;
  vars["--tp-duration-base"] = preset.motion.base;
  vars["--tp-duration-slow"] = preset.motion.slow;
  vars["--tp-ease"] = preset.motion.ease;
  vars["--tp-font-heading"] = fontPair.heading;
  vars["--tp-font-body"] = fontPair.body;
  return vars;
}

/** Data attributes for the site root: CSS hooks for mode and decoration. */
export function themeDataAttributes(theme: ResolvedTheme) {
  return {
    "data-theme": theme.preset.id,
    "data-mode": theme.preset.mode,
    "data-decor": theme.preset.decor,
    "data-font-pair": theme.fontPair.id,
    "data-colorway": theme.colorwayId,
  } as const;
}
