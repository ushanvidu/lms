import { env, platformOrigins } from "@/lib/env";
import { PREVIEW_ENTRY_TTL_S, safePreviewPath, signPreview } from "@/lib/preview/token";

/**
 * The URL the dashboard iframe opens: the site's own subdomain + /api/preview with a 2-minute
 * entry token (app/api/preview/route.ts swaps it for an 8-hour site-bound cookie). Only call it
 * after the user's access to `siteId` was checked.
 */
export function previewEntryUrlFor(siteId: string, slug: string, path = "/"): string {
  const e = env();
  const token = signPreview({ kind: "entry", siteId, slug, exp: Math.floor(Date.now() / 1000) + PREVIEW_ENTRY_TTL_S }, e.BETTER_AUTH_SECRET);
  const url = new URL("/api/preview", platformOrigins(e.PLATFORM_DOMAIN).site(slug));
  url.searchParams.set("token", token);
  url.searchParams.set("path", safePreviewPath(path));
  return url.toString();
}
