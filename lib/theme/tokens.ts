import type { Hex } from "@/lib/theme/color";

/** Theme ids as used in URLs, CSS and the dashboard. Maps 1:1 to the Prisma ThemePreset enum. */
export const THEME_IDS = ["scholar", "chalkboard", "bright-minds", "exam-pro"] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const THEME_ID_BY_ENUM = {
  SCHOLAR: "scholar",
  CHALKBOARD: "chalkboard",
  BRIGHT_MINDS: "bright-minds",
  EXAM_PRO: "exam-pro",
} as const satisfies Record<string, ThemeId>;

/**
 * Every colour a theme needs. Borders, rings and tints are derived in CSS with color-mix, so they
 * always match. Contrast rules (tested for every colourway):
 *   text, muted                 on bg, surface, surfaceAlt   >= 4.5
 *   onPrimary on primary, onAccent on accent, onInverse/mutedInverse on inverse >= 4.5
 *   ring on bg                                                 >= 3
 */
export type ColorTokens = {
  bg: Hex;
  surface: Hex; // cards
  surfaceAlt: Hex; // alternate section background
  text: Hex;
  muted: Hex;
  primary: Hex; // solid tags, pressed chips, secondary buttons
  onPrimary: Hex;
  accent: Hex; // the main call to action (Enrol)
  onAccent: Hex;
  inverse: Hex; // contrasting band (results wall, footer)
  onInverse: Hex;
  mutedInverse: Hex;
  ring: Hex; // focus outline
};

export type Colorway = { id: string; name: string; colors: ColorTokens };

export type FontPairId = "classic" | "handwritten" | "rounded" | "condensed";

export type DecorStyle = "underline" | "chalk" | "blob" | "marker";

export type ThemePreset = {
  id: ThemeId;
  name: string;
  description: string;
  mode: "light" | "dark";
  defaultFontPair: FontPairId;
  /** Curated, contrast-checked palettes. The first is the default. */
  colorways: readonly Colorway[];
  shape: {
    radiusCard: string;
    radiusControl: string; // buttons, chips, inputs
    radiusTag: string;
    borderWidth: string;
    borderStyle: "solid" | "dashed";
  };
  shadow: { card: string; raised: string };
  type: {
    scale: number; // multiplies the fluid type scale
    headingWeight: number;
    headingTracking: string; // Latin only; Sinhala/Tamil always use 0
    headingTransform: "none" | "uppercase";
  };
  motion: { fast: string; base: string; slow: string; ease: string };
  decor: DecorStyle;
};
