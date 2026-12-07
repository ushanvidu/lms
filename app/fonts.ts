import { Geist } from "next/font/google";

// Platform + dashboard UI font. Teacher-site fonts are per theme (phase 2).
// preload: false. global-not-found imports it, so a preload would go out as a Link header on
// every response, teacher sites included (29 KB they never use).
export const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], preload: false });
