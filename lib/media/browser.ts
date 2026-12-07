import { MAX_UPLOAD_BYTES } from "@/lib/media/uses";

/**
 * Browser half of the upload pipeline: crop the chosen area and shrink it to the use's size
 * before upload, so phone photos (often 5–12 MB) fit the 4 MB request limit and upload fast on
 * mobile data. The server re-encodes everything anyway (lib/media/process.ts).
 */

export type CropArea = { x: number; y: number; width: number; height: number };

export type UploadedAsset = { id: string; url: string; width: number | null; height: number | null; blurDataUrl: string | null; size: number };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This photo format can't be opened in the browser. Try a JPG or PNG."));
    img.src = src;
  });
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't prepare the photo."))), "image/jpeg", quality));
}

/** The cropped area, scaled down so its longest side is at most `maxSide`, as a JPEG. */
export async function cropAndShrink(src: string, area: CropArea, maxSide: number): Promise<Blob> {
  const img = await loadImage(src);
  const scale = Math.min(1, maxSide / Math.max(area.width, area.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Couldn't prepare the photo.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.9, 0.8, 0.65]) {
    const blob = await toBlob(canvas, quality);
    if (blob.size <= MAX_UPLOAD_BYTES) return blob;
  }
  throw new Error("This photo is too large. Try a smaller one.");
}

export async function uploadAsset(siteId: string, file: Blob, use: string, filename: string): Promise<UploadedAsset> {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("That file is too large (4 MB at most).");
  const body = new FormData();
  body.set("file", file, filename);
  body.set("use", use);
  const response = await fetch(`/api/sites/${encodeURIComponent(siteId)}/assets`, { method: "POST", body });
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok || !json || typeof json !== "object" || !("id" in json)) {
    const message = json && typeof json === "object" && "error" in json && typeof json.error === "string" ? json.error : "Upload failed. Please try again.";
    throw new Error(message);
  }
  return json as UploadedAsset;
}
