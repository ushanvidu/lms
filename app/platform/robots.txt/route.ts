import { classifyHost } from "@/lib/tenancy/host";
import { env, platformOrigins } from "@/lib/env";
import { DISALLOW_ALL, robotsTxt } from "@/lib/seo/files";
import { textFile } from "@/lib/seo/responses";

/**
 * robots.txt of the marketing host, and of preview deployments (which proxy.ts also routes to
 * /platform): previews must never be crawled. /s/ is the site preview mirror.
 */
export function GET(request: Request) {
  const { PLATFORM_DOMAIN } = env();
  if (classifyHost(request.headers.get("host"), PLATFORM_DOMAIN).kind !== "platform") return textFile(robotsTxt(DISALLOW_ALL), "text/plain");
  const origin = platformOrigins(PLATFORM_DOMAIN).marketing;
  return textFile(robotsTxt({ rules: { userAgent: "*", allow: "/", disallow: "/s/" }, sitemap: `${origin}/sitemap.xml` }), "text/plain");
}
