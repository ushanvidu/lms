import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { MediaError, processImage } from "@/lib/media/process";

const png = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 30, g: 60, b: 140 } } })
    .withMetadata({ exif: { IFD0: { Copyright: "test" } } })
    .png()
    .toBuffer()
    .then((b) => new Uint8Array(b));

describe("processImage", () => {
  it("re-encodes as WebP, caps the long side and drops metadata", async () => {
    const out = await processImage(await png(3000, 2000), "result");
    expect(out.mime).toBe("image/webp");
    expect(Math.max(out.width, out.height)).toBe(800);
    expect(out.blurDataUrl).toMatch(/^data:image\/webp;base64,/);
    const meta = await sharp(out.bytes).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
  });

  it("never enlarges a small image", async () => {
    const out = await processImage(await png(300, 200), "cover");
    expect([out.width, out.height]).toEqual([300, 200]);
  });

  it("rejects files that aren't images", async () => {
    await expect(processImage(new TextEncoder().encode("<svg onload=alert(1)>"), "gallery")).rejects.toBeInstanceOf(MediaError);
  });
});
