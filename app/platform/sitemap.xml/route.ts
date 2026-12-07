import { env, platformOrigins } from "@/lib/env";
import { sitemapXml } from "@/lib/seo/files";
import { textFile } from "@/lib/seo/responses";

/** The marketing site is one page for now (D10: English only). Teacher sites list themselves. */
export function GET() {
  const origin = platformOrigins(env().PLATFORM_DOMAIN).marketing;
  return textFile(sitemapXml([{ url: `${origin}/` }, { url: `${origin}/privacy` }]), "application/xml");
}
