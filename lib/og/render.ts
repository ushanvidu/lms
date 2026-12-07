import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import sharp from "sharp";
import { configureOgFonts, OG_FAMILIES } from "@/lib/og/fonts";
import type { OgCard } from "@/lib/og/model";
import { clip } from "@/lib/seo/text";

/**
 * Draws a share image (1200x630 JPEG) with sharp: shapes as SVG, text with Pango + HarfBuzz so
 * Sinhala and Tamil are shaped correctly (next/og's satori can't: decision D31), photos
 * composited in. Big type and a strong band so the card stays readable as a WhatsApp thumbnail.
 */

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
const PAD = 72;
const BAND = 104; // bottom band
const STRIPE = 14; // top accent stripe
const PHOTO = 330; // site card portrait / monogram square
const COVER_W = 420; // post card cover panel
const RADIUS = 28;

type Layer = { input: Buffer; top: number; left: number };
type TextStyle = { family: string; bold: boolean; size: number; color: string; width: number; lang: string; lineSpacing?: number };

const escapeMarkup = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function drawText(text: string, style: TextStyle): Promise<{ input: Buffer; width: number; height: number }> {
  const font = `${style.family} ${style.bold ? "Bold" : "Regular"} ${style.size}`;
  const markup = `<span font="${escapeMarkup(font)}" foreground="${style.color}" lang="${style.lang}">${escapeMarkup(text)}</span>`;
  const { data, info } = await sharp({
    text: { text: markup, width: style.width, dpi: 72, rgba: true, wrap: "word-char", spacing: Math.round(style.size * (style.lineSpacing ?? 0.18)) },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

/** The largest size (then the shortest cut of the text) that fits in maxHeight. */
async function fitText(text: string, style: Omit<TextStyle, "size">, sizes: number[], maxHeight: number) {
  for (let cut = text.length; cut > 8; cut = Math.floor(cut * 0.8)) {
    const value = cut === text.length ? text : clip(text, cut);
    for (const size of sizes) {
      const drawn = await drawText(value, { ...style, size });
      if (drawn.height <= maxHeight) return drawn;
    }
  }
  return drawText(clip(text, 8), { ...style, size: sizes[sizes.length - 1] });
}

const UPLOADS_DIR = resolve(process.cwd(), ".uploads");

/** Portrait or cover bytes: a public URL (R2) or, in development, a /media/... file in .uploads. */
async function loadImage(src: string): Promise<Buffer | null> {
  try {
    if (/^https?:\/\//.test(src)) {
      const res = await fetch(src, { signal: AbortSignal.timeout(4_000) });
      if (!res.ok || Number(res.headers.get("content-length") ?? 0) > 10_000_000) return null;
      return Buffer.from(await res.arrayBuffer());
    }
    if (src.startsWith("/media/")) {
      const file = resolve(UPLOADS_DIR, ...src.slice("/media/".length).split("/").map(decodeURIComponent));
      if (!file.startsWith(UPLOADS_DIR + sep)) return null;
      return await readFile(file);
    }
  } catch (error) {
    console.warn("[og] couldn't load image", src, error instanceof Error ? error.message : error);
  }
  return null;
}

async function photo(src: string | null, width: number, height: number): Promise<Buffer | null> {
  const bytes = src ? await loadImage(src) : null;
  if (!bytes) return null;
  const mask = Buffer.from(`<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${RADIUS}" fill="#fff"/></svg>`);
  return sharp(bytes)
    .rotate()
    .resize(width, height, { fit: "cover", position: "attention" })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

export async function renderOgCard(card: OgCard): Promise<Uint8Array> {
  configureOgFonts();
  const c = card.colors;
  const heading = card.serif ? OG_FAMILIES.serifHeading : OG_FAMILIES.sansHeading;
  const bodyTop = STRIPE + 56;
  const bodyBottom = OG_HEIGHT - BAND - 48;
  const layers: Layer[] = [];
  const shapes: string[] = [];

  // Picture: portrait (site) / cover (post); the site card falls back to a monogram tile.
  const isSite = card.kind === "site";
  const picW = isSite ? PHOTO : COVER_W;
  const picH = isSite ? PHOTO : bodyBottom - bodyTop + 24;
  const picLeft = isSite ? PAD : OG_WIDTH - PAD - COVER_W;
  const picTop = isSite ? Math.round((bodyTop + bodyBottom - PHOTO) / 2) : bodyTop - 12;
  const pic = await photo(card.image, picW, picH);
  let textLeft = PAD;
  let textWidth = OG_WIDTH - 2 * PAD;
  if (pic) {
    layers.push({ input: pic, top: picTop, left: picLeft });
  } else if (isSite) {
    shapes.push(`<rect x="${picLeft}" y="${picTop}" width="${PHOTO}" height="${PHOTO}" rx="${RADIUS}" fill="${c.primary}"/>`);
    const mono = await fitText(card.monogram || "·", { family: heading, bold: true, color: c.onPrimary, width: PHOTO - 40, lang: card.lang }, [150, 120, 96], PHOTO - 60);
    layers.push({ input: mono.input, top: picTop + Math.round((PHOTO - mono.height) / 2), left: picLeft + Math.round((PHOTO - mono.width) / 2) });
  }
  if (isSite) {
    textLeft = PAD + PHOTO + 56;
    textWidth = OG_WIDTH - textLeft - PAD;
  } else if (pic) {
    textWidth = OG_WIDTH - 2 * PAD - COVER_W - 48;
  }

  // Text column: eyebrow, title, subtitle; vertically centred in the body area.
  const blocks = [];
  if (card.eyebrow) blocks.push({ gap: 18, drawn: await fitText(card.eyebrow, { family: OG_FAMILIES.body, bold: true, color: c.muted, width: textWidth, lang: card.lang }, [30, 26], 84) });
  const titleSizes = isSite ? [84, 72, 62, 54, 46] : [70, 62, 54, 46, 40];
  blocks.push({ gap: 22, drawn: await fitText(card.title, { family: heading, bold: true, color: c.text, width: textWidth, lang: card.lang, lineSpacing: 0.08 }, titleSizes, isSite ? 220 : 270) });
  if (card.subtitle) blocks.push({ gap: 0, drawn: await fitText(card.subtitle, { family: OG_FAMILIES.body, bold: !isSite, color: isSite ? c.muted : c.text, width: textWidth, lang: card.lang }, [34, 30, 26], 130) });
  const total = blocks.reduce((sum, b) => sum + b.drawn.height + b.gap, 0);
  let y = Math.max(bodyTop, Math.round((bodyTop + bodyBottom - total) / 2));
  for (const b of blocks) {
    layers.push({ input: b.drawn.input, top: y, left: textLeft });
    y += b.drawn.height + b.gap;
  }

  // Bottom band: town and address left, phone right.
  const bandTop = OG_HEIGHT - BAND;
  const right = card.footerRight ? await drawText(card.footerRight, { family: OG_FAMILIES.body, bold: true, size: 30, color: c.onInverse, width: 420, lang: card.lang }) : null;
  const leftWidth = OG_WIDTH - 2 * PAD - (right ? right.width + 40 : 0);
  const left = card.footerLeft ? await fitText(card.footerLeft, { family: OG_FAMILIES.body, bold: false, color: c.onInverse, width: leftWidth, lang: card.lang }, [30, 26, 22], BAND - 30) : null;
  if (left) layers.push({ input: left.input, top: bandTop + Math.round((BAND - left.height) / 2), left: PAD });
  if (right) layers.push({ input: right.input, top: bandTop + Math.round((BAND - right.height) / 2), left: OG_WIDTH - PAD - right.width });

  const background = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}">` +
      `<rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="${c.surfaceAlt}"/>` +
      `<circle cx="${OG_WIDTH - 40}" cy="40" r="230" fill="${c.accent}" fill-opacity="0.12"/>` +
      `<rect width="${OG_WIDTH}" height="${STRIPE}" fill="${c.accent}"/>` +
      `<rect y="${bandTop}" width="${OG_WIDTH}" height="${BAND}" fill="${c.inverse}"/>` +
      shapes.join("") +
      `</svg>`,
  );
  const jpeg = await sharp(background).composite(layers).flatten({ background: c.surfaceAlt }).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Uint8Array(jpeg);
}
