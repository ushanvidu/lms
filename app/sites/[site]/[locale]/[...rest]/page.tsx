import { notFound } from "next/navigation";

/** Any path a site doesn't have: render the site's own 404 (../not-found.tsx), not the platform one. */
export default function UnknownSitePath() {
  notFound();
}
