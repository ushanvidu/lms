import type { NextConfig } from "next";
import { BASELINE_HEADERS } from "./lib/security/headers";

type RemotePattern = Exclude<NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number], URL>;

/** Uploaded images in production are served from the R2 public URL (lib/storage/url.ts). */
function r2Pattern(): RemotePattern[] {
  const raw = process.env.R2_PUBLIC_URL;
  if (!raw) return [];
  const url = new URL(raw);
  return [{ protocol: url.protocol === "http:" ? "http" : "https", hostname: url.hostname, pathname: `${url.pathname.replace(/\/$/, "")}/**` }];
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // One branded 404 across our three root layouts (platform, dashboard, sites).
    globalNotFound: true,
  },
  images: {
    // Phones on 4G: AVIF first, WebP for browsers without AVIF (phase 5 budget).
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    remotePatterns: [
      // YouTube thumbnails of the "lite" video players.
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
      ...r2Pattern(),
    ],
  },
  // Pages get their security headers from proxy.ts (per host); these paths skip the proxy.
  async headers() {
    const baseline = Object.entries(BASELINE_HEADERS).map(([key, value]) => ({ key, value }));
    return ["/api/:path*", "/media/:path*", "/_next/:path*"].map((source) => ({ source, headers: baseline }));
  },
  // The share-image routes draw text with these fonts (lib/og/fonts.ts); bundle them.
  outputFileTracingIncludes: {
    "/sites/**/og": ["./assets/og-fonts/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
