/**
 * Colour maths for themes: hex <-> sRGB <-> OKLCH, WCAG 2.x contrast, and helpers that move a
 * colour until it meets a contrast target. Pure and dependency-free so it runs in the dashboard,
 * on the server and in tests.
 */

export type Hex = `#${string}`;
type Rgb = { r: number; g: number; b: number }; // 0..1, gamma-encoded sRGB
export type Oklch = { l: number; c: number; h: number }; // l 0..1, c >= 0, h degrees

export const AA_TEXT = 4.5; // WCAG 1.4.3, normal text
export const AA_LARGE = 3; // large text and UI components (1.4.11)

// ---------------------------------------------------------------- hex / rgb

export function isHex(value: string): value is Hex {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

function hexToRgb(hex: string): Rgb {
  if (!isHex(hex)) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  const n = Number.parseInt(hex.slice(1), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

function rgbToHex({ r, g, b }: Rgb): Hex {
  const to = (v: number) =>
    Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase() as Hex;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

// ---------------------------------------------------------------- contrast (WCAG 2.x)

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** The candidate with the highest contrast against `bg`. */
export function mostReadable(bg: string, candidates: readonly Hex[]): { color: Hex; ratio: number } {
  let best = { color: candidates[0], ratio: contrastRatio(bg, candidates[0]) };
  for (const color of candidates.slice(1)) {
    const ratio = contrastRatio(bg, color);
    if (ratio > best.ratio) best = { color, ratio };
  }
  return best;
}

// ---------------------------------------------------------------- OKLCH

export function hexToOklch(hex: string): Oklch {
  const { r, g, b } = hexToRgb(hex);
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h };
}

function oklchToRgb({ l, c, h }: Oklch): Rgb {
  const hr = (h * Math.PI) / 180;
  const A = c * Math.cos(hr);
  const B = c * Math.sin(hr);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: toGamma(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    g: toGamma(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    b: toGamma(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  };
}

const inGamut = ({ r, g, b }: Rgb) => [r, g, b].every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** OKLCH -> hex, reducing chroma until the colour fits in sRGB (keeps lightness and hue). */
export function oklchToHex(color: Oklch): Hex {
  const l = Math.min(1, Math.max(0, color.l));
  let lo = 0;
  let hi = Math.max(0, color.c);
  if (inGamut(oklchToRgb({ l, c: hi, h: color.h }))) return rgbToHex(oklchToRgb({ l, c: hi, h: color.h }));
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToRgb({ l, c: mid, h: color.h }))) lo = mid;
    else hi = mid;
  }
  return rgbToHex(oklchToRgb({ l, c: lo, h: color.h }));
}

// ---------------------------------------------------------------- contrast enforcement

/**
 * Move `fg` lighter or darker (whichever direction increases contrast with `bg`) in OKLCH until
 * it reaches `min` against every background. Hue is kept, so the result still "matches".
 * Returns the original colour when it already passes.
 */
export function ensureContrast(fg: string, backgrounds: string | readonly string[], min: number): Hex {
  const bgs = typeof backgrounds === "string" ? [backgrounds] : backgrounds;
  const passes = (hex: string) => bgs.every((bg) => contrastRatio(hex, bg) >= min);
  if (passes(fg)) return fg.toUpperCase() as Hex;

  const start = hexToOklch(fg);
  const bgIsLight = bgs.reduce((sum, bg) => sum + relativeLuminance(bg), 0) / bgs.length > 0.18;
  const step = bgIsLight ? -0.01 : 0.01;
  for (let l = start.l; l >= 0 && l <= 1; l += step) {
    const candidate = oklchToHex({ ...start, l });
    if (passes(candidate)) return candidate;
  }
  return bgIsLight ? "#000000" : "#FFFFFF";
}

/** Mix two hex colours in OKLab-ish space by OKLCH interpolation (t = 0 -> a, 1 -> b). */
export function mix(a: string, b: string, t: number): Hex {
  const x = hexToOklch(a);
  const y = hexToOklch(b);
  // Interpolate hue along the shortest arc; fall back to the other hue when one side is grey.
  let dh = y.h - x.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  const h = x.c < 0.01 ? y.h : y.c < 0.01 ? x.h : x.h + dh * t;
  return oklchToHex({ l: x.l + (y.l - x.l) * t, c: x.c + (y.c - x.c) * t, h });
}
