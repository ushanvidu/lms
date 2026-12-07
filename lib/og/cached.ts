import { cacheLife, cacheTag } from "next/cache";
import type { OgCard } from "@/lib/og/model";
import { renderOgCard } from "@/lib/og/render";

/**
 * The rendered JPEG, cached by everything it shows (the card is the cache key) and tagged with
 * the site (and its posts), so Publish clears it. Typed arrays are valid cached values.
 */
export async function cachedOgImage(card: OgCard, tags: string[]): Promise<Uint8Array> {
  "use cache";
  cacheLife("max");
  cacheTag(...tags);
  return renderOgCard(card);
}

/**
 * Share images are requested with ?v={hash of what they show} (lib/seo/metadata.ts), so the
 * current version can be cached for a year by browsers, WhatsApp and the CDN; an old or missing
 * version gets the current image with a short lifetime.
 */
export function ogImageResponse(bytes: Uint8Array, request: Request, currentUrl: string): Response {
  const asked = new URL(request.url).searchParams.get("v");
  const current = new URL(currentUrl).searchParams.get("v");
  return new Response(bytes as Uint8Array<ArrayBuffer>, {
    headers: {
      "content-type": "image/jpeg",
      "content-length": String(bytes.byteLength),
      "cache-control": asked && asked === current ? "public, max-age=31536000, immutable" : "public, max-age=600, s-maxage=600",
    },
  });
}
