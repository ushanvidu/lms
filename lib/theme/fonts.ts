import {
  Baloo_Thambi_2,
  Catamaran,
  Gemunu_Libre,
  Inter,
  Kalam,
  Kavivanar,
  Newsreader,
  Noto_Sans_Sinhala,
  Noto_Sans_Tamil,
  Noto_Serif_Sinhala,
  Noto_Serif_Tamil,
  Nunito,
  Oswald,
  Yaldevi,
} from "next/font/google";
import { FONT_PAIRS, type FontVar } from "@/lib/theme/font-pairs";
import type { FontPairId } from "@/lib/theme/tokens";

/**
 * Teacher-site fonts, self-hosted by next/font (no request to Google at runtime).
 * - preload: false. A site uses one pair (2–6 faces), and with unicode-range a browser downloads
 *   only the faces and scripts that actually appear on the page. Fallback metrics are adjusted,
 *   so swapping in the web font doesn't shift layout.
 * - Sinhala and Tamil faces load only their own subset; Latin text uses the Latin face.
 */
// next/font requires literal option objects (no spreads), hence the repetition below.
const newsreader = Newsreader({ display: "swap", preload: false, subsets: ["latin"], variable: "--font-newsreader" });
const inter = Inter({ display: "swap", preload: false, subsets: ["latin"], variable: "--font-inter" });
const kalam = Kalam({ display: "swap", preload: false, subsets: ["latin"], weight: ["400", "700"], variable: "--font-kalam" });
const nunito = Nunito({ display: "swap", preload: false, subsets: ["latin"], variable: "--font-nunito" });
const oswald = Oswald({ display: "swap", preload: false, subsets: ["latin"], variable: "--font-oswald" });
const notoSerifSinhala = Noto_Serif_Sinhala({ display: "swap", preload: false, subsets: ["sinhala"], variable: "--font-noto-serif-sinhala" });
const notoSansSinhala = Noto_Sans_Sinhala({ display: "swap", preload: false, subsets: ["sinhala"], variable: "--font-noto-sans-sinhala" });
const yaldevi = Yaldevi({ display: "swap", preload: false, subsets: ["sinhala"], variable: "--font-yaldevi" });
const gemunuLibre = Gemunu_Libre({ display: "swap", preload: false, subsets: ["sinhala"], variable: "--font-gemunu-libre" });
const notoSerifTamil = Noto_Serif_Tamil({ display: "swap", preload: false, subsets: ["tamil"], variable: "--font-noto-serif-tamil" });
const notoSansTamil = Noto_Sans_Tamil({ display: "swap", preload: false, subsets: ["tamil"], variable: "--font-noto-sans-tamil" });
const kavivanar = Kavivanar({ display: "swap", preload: false, subsets: ["tamil"], weight: "400", variable: "--font-kavivanar" });
const balooThambi = Baloo_Thambi_2({ display: "swap", preload: false, subsets: ["tamil"], variable: "--font-baloo-thambi" });
const catamaran = Catamaran({ display: "swap", preload: false, subsets: ["tamil"], variable: "--font-catamaran" });

const FONT_CLASS: Record<FontVar, string> = {
  "--font-newsreader": newsreader.variable,
  "--font-inter": inter.variable,
  "--font-kalam": kalam.variable,
  "--font-nunito": nunito.variable,
  "--font-oswald": oswald.variable,
  "--font-noto-serif-sinhala": notoSerifSinhala.variable,
  "--font-noto-sans-sinhala": notoSansSinhala.variable,
  "--font-yaldevi": yaldevi.variable,
  "--font-gemunu-libre": gemunuLibre.variable,
  "--font-noto-serif-tamil": notoSerifTamil.variable,
  "--font-noto-sans-tamil": notoSansTamil.variable,
  "--font-kavivanar": kavivanar.variable,
  "--font-baloo-thambi": balooThambi.variable,
  "--font-catamaran": catamaran.variable,
};

/** Class names that define the CSS variables one font pair needs. Put them on the site root. */
export function fontPairClassName(pair: FontPairId): string {
  return FONT_PAIRS[pair].vars.map((v) => FONT_CLASS[v]).join(" ");
}

/** Every font variable: for /dev/themes, which shows all pairs on one page. */
export const ALL_FONT_CLASSES = Object.values(FONT_CLASS).join(" ");
