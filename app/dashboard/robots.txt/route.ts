import { DISALLOW_ALL, robotsTxt } from "@/lib/seo/files";
import { textFile } from "@/lib/seo/responses";

/** app.PLATFORM_DOMAIN/robots.txt: the dashboard is never crawled (pages also send noindex). */
export function GET() {
  return textFile(robotsTxt(DISALLOW_ALL), "text/plain");
}
