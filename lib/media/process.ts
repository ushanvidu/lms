import sharp from "sharp";
import { IMAGE_USES, MAX_UPLOAD_BYTES, type ImageUse } from "@/lib/media/uses";

/**
 * Automatic compression for uploads (phase 6). Every image is decoded and re-encoded on the
 * server, whatever the browser sent:
 *  - EXIF orientation applied, then all metadata dropped (phone photos carry GPS positions);
 *  - longest side capped per use, never enlarged;
 *  - stored as WebP (next/image then serves AVIF/WebP at the right width);
 *  - a 16-pixel blurred placeholder for next/image `placeholder="blur"`.
 * Anything sharp can't decode as one of the accepted formats is rejected.
 */

export { IMAGE_USES, isImageUse, MAX_UPLOAD_BYTES, type ImageUse } from "@/lib/media/uses";
const ACCEPTED = new Set(["jpeg", "png", "webp", "avif", "gif", "heif"]);
const MAX_INPUT_PIXELS = 50_000_000;

export class MediaError extends Error {}

export type ProcessedImage = { bytes: Uint8Array; width: number; height: number; mime: "image/webp"; blurDataUrl: string };

export async function processImage(input: Uint8Array, use: ImageUse): Promise<ProcessedImage> {
  if (input.byteLength > MAX_UPLOAD_BYTES) throw new MediaError("That file is too large. Choose an image under 4 MB.");
  let format: string | undefined;
  try {
    format = (await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata()).format;
  } catch {
    throw new MediaError("That file isn't an image we can read. Use a JPEG, PNG or WebP photo.");
  }
  if (!format || !ACCEPTED.has(format)) throw new MediaError("Use a JPEG, PNG or WebP photo.");

  const { maxSide } = IMAGE_USES[use];
  const base = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, animated: false })
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true });
  const { data, info } = await base.clone().webp({ quality: 80, effort: 4 }).toBuffer({ resolveWithObject: true });
  const blur = await base.clone().resize({ width: 16, height: 16, fit: "inside" }).webp({ quality: 40 }).toBuffer();
  return {
    bytes: new Uint8Array(data),
    width: info.width,
    height: info.height,
    mime: "image/webp",
    blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}`,
  };
}

/** Documents for the Resources section: PDF only, checked by its signature, not its name. */
export function checkPdf(input: Uint8Array): void {
  if (input.byteLength > MAX_UPLOAD_BYTES) throw new MediaError("That file is too large. Choose a PDF under 4 MB.");
  const head = new TextDecoder().decode(input.subarray(0, 5));
  if (head !== "%PDF-") throw new MediaError("Only PDF files can be uploaded as resources.");
}
