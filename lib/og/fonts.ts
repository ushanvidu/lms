import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Point fontconfig at the bundled share-image fonts (assets/og-fonts) and nothing else, so text
 * renders the same locally and on Vercel (which has almost no system fonts). Must run before
 * sharp draws its first text: fontconfig reads its configuration once per process.
 *
 * PANGOCAIRO_BACKEND=fc makes Pango use fontconfig on macOS too (it defaults to CoreText there,
 * which ignores our fonts); Linux always uses fontconfig.
 */
export const OG_FONTS_DIR = join(process.cwd(), "assets", "og-fonts");

let configured = false;

export function configureOgFonts(): void {
  if (configured) return;
  const dir = mkdtempSync(join(tmpdir(), "og-fontconfig-"));
  const file = join(dir, "fonts.conf");
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  writeFileSync(
    file,
    `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "fonts.dtd">\n<fontconfig>\n  <dir>${escape(OG_FONTS_DIR)}</dir>\n  <cachedir>${escape(dir)}</cachedir>\n</fontconfig>\n`,
  );
  process.env.FONTCONFIG_FILE = file;
  process.env.PANGOCAIRO_BACKEND = "fc";
  configured = true;
}

/** Pango font families: Latin face first, then Sinhala, then Tamil (per-glyph fallback). */
export const OG_FAMILIES = {
  serifHeading: "Newsreader, Noto Serif Sinhala, Noto Serif Tamil",
  sansHeading: "Inter, Noto Sans Sinhala, Noto Sans Tamil",
  body: "Inter, Noto Sans Sinhala, Noto Sans Tamil",
} as const;
