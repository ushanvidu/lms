import { env } from "@/lib/env";

/**
 * Public URL of a stored asset. R2 in production (R2_PUBLIC_URL, a custom domain on the bucket);
 * in local development files live in .uploads/ and are served from /media/* (phase 6 adds the
 * upload flow and the dev route). Keys look like sites/{siteId}/....
 */
export function assetUrl(key: string): string {
  const base = env().R2_PUBLIC_URL;
  const path = key.split("/").map(encodeURIComponent).join("/");
  return base ? `${base.replace(/\/$/, "")}/${path}` : `/media/${path}`;
}
