# Share-image fonts

Static TrueType files used by `lib/og/*` to draw the share images (`/og`, `/posts/{slug}/og`)
with sharp. They are drawn with Pango and HarfBuzz, which shape Sinhala and Tamil
correctly. next/og (satori) can't (phase 5, decision D31).

| File | Family | Used for |
|---|---|---|
| `Inter-400.ttf`, `Inter-700.ttf` | Inter | Latin text, sans font pairs |
| `Newsreader-700.ttf` | Newsreader | Latin headings, "Classic serif" pair |
| `NotoSansSinhala-400/700.ttf`, `NotoSerifSinhala-700.ttf` | Noto Sans / Serif Sinhala | Sinhala |
| `NotoSansTamil-400/700.ttf`, `NotoSerifTamil-700.ttf` | Noto Sans / Serif Tamil | Tamil |

All are from Google Fonts, under the SIL Open Font License 1.1 (`licenses/`). They are bundled
into the OG route functions with `outputFileTracingIncludes` (next.config.ts). Only these fonts
are visible to the renderer (a private fontconfig file), so images look the same on every
machine.
