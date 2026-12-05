import type { FontPairId } from "@/lib/theme/tokens";

/**
 * Font pairs, independent of the theme: a teacher can put any pair on any preset.
 * Each stack lists a Latin face, then a Sinhala face, then a Tamil face. The browser falls
 * through per glyph, so one font-family covers all three scripts (the Claude Design boards use
 * the same pattern). `vars` are the next/font CSS variables (lib/theme/fonts.ts) a pair needs.
 */

export type FontPair = {
  id: FontPairId;
  name: string;
  heading: string;
  body: string;
  vars: readonly FontVar[];
};

export const FONT_VARS = [
  "--font-newsreader",
  "--font-inter",
  "--font-kalam",
  "--font-nunito",
  "--font-oswald",
  "--font-noto-serif-sinhala",
  "--font-noto-sans-sinhala",
  "--font-yaldevi",
  "--font-gemunu-libre",
  "--font-noto-serif-tamil",
  "--font-noto-sans-tamil",
  "--font-kavivanar",
  "--font-baloo-thambi",
  "--font-catamaran",
] as const;
export type FontVar = (typeof FONT_VARS)[number];

const stack = (vars: readonly FontVar[], generic: string) => [...vars.map((v) => `var(${v})`), generic].join(", ");

function pair(
  id: FontPairId,
  name: string,
  heading: readonly FontVar[],
  headingGeneric: string,
  body: readonly FontVar[],
  bodyGeneric: string,
): FontPair {
  return {
    id,
    name,
    heading: stack(heading, headingGeneric),
    body: stack(body, bodyGeneric),
    vars: [...new Set([...heading, ...body])],
  };
}

export const FONT_PAIRS: Record<FontPairId, FontPair> = {
  classic: pair(
    "classic",
    "Classic serif",
    ["--font-newsreader", "--font-noto-serif-sinhala", "--font-noto-serif-tamil"],
    "Georgia, serif",
    ["--font-inter", "--font-noto-sans-sinhala", "--font-noto-sans-tamil"],
    "system-ui, sans-serif",
  ),
  handwritten: pair(
    "handwritten",
    "Handwritten",
    ["--font-kalam", "--font-yaldevi", "--font-kavivanar"],
    "'Comic Sans MS', cursive",
    ["--font-nunito", "--font-noto-sans-sinhala", "--font-noto-sans-tamil"],
    "system-ui, sans-serif",
  ),
  rounded: pair(
    "rounded",
    "Rounded",
    ["--font-nunito", "--font-noto-sans-sinhala", "--font-baloo-thambi"],
    "system-ui, sans-serif",
    ["--font-nunito", "--font-noto-sans-sinhala", "--font-baloo-thambi"],
    "system-ui, sans-serif",
  ),
  condensed: pair(
    "condensed",
    "Bold condensed",
    ["--font-oswald", "--font-gemunu-libre", "--font-catamaran"],
    "'Arial Narrow', sans-serif",
    ["--font-inter", "--font-noto-sans-sinhala", "--font-noto-sans-tamil"],
    "system-ui, sans-serif",
  ),
};

export function isFontPairId(value: string | null | undefined): value is FontPairId {
  return value != null && value in FONT_PAIRS;
}
