/**
 * Upload kinds shared by the browser (crop + shrink before upload) and the server
 * (lib/media/process.ts re-encodes to these limits). No sharp import: safe in client code.
 */
export const IMAGE_USES = {
  portrait: { maxSide: 1600, label: "Portrait", aspects: [4 / 5] },
  cover: { maxSide: 1920, label: "Post cover", aspects: [16 / 9] },
  gallery: { maxSide: 1920, label: "Gallery photo", aspects: [4 / 3, 1, 3 / 4] },
  result: { maxSide: 800, label: "Student photo", aspects: [1] },
} as const;
export type ImageUse = keyof typeof IMAGE_USES;
export const isImageUse = (v: unknown): v is ImageUse => typeof v === "string" && Object.hasOwn(IMAGE_USES, v);

/** Request body limit (Vercel functions accept 4.5 MB): the browser crops and shrinks first. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Per-site storage quota (phase 8, D59). Optimised images are ~100–400 KB, so this is generous. */
export const SITE_QUOTA = { files: 1000, bytes: 300 * 1024 * 1024 } as const;
