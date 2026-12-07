import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { renderOgCard } from "@/lib/og/render";
import type { OgCard } from "@/lib/og/model";

const colors: OgCard["colors"] = { surfaceAlt: "#F3EEE2", text: "#14213D", muted: "#4A5568", primary: "#14213D", onPrimary: "#FFFFFF", accent: "#D4A24C", inverse: "#14213D", onInverse: "#FFFFFF", mutedInverse: "#CBD5E1" };

describe("share-image renderer", () => {
  it("draws a 1200x630 JPEG small enough for WhatsApp, in Sinhala, with no photo", async () => {
    const card: OgCard = { kind: "site", lang: "si", colors, serif: true, eyebrow: "5 ශ්‍රේණිය ශිෂ්‍යත්වය", title: "දිලානි සේනානායක", subtitle: "ශ්‍රී ලංකා", footerLeft: "මහනුවර  ·  dilani.lk", footerRight: "+94 70 000 0202", monogram: "දිසේ", image: null };
    const bytes = await renderOgCard(card);
    const meta = await sharp(bytes).metadata();
    expect(meta).toMatchObject({ format: "jpeg", width: 1200, height: 630 });
    expect(bytes.byteLength).toBeLessThan(300_000);
  });
  it("survives a missing photo and an over-long title", async () => {
    const card: OgCard = { kind: "post", lang: "en", colors, serif: false, eyebrow: "News", title: "Very long title ".repeat(30), subtitle: "Teacher", footerLeft: "x.lk", footerRight: "", monogram: "T", image: "/media/does-not-exist.jpg" };
    expect((await sharp(await renderOgCard(card)).metadata()).height).toBe(630);
  });
});
