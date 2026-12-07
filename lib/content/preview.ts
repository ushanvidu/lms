import { cookies, draftMode } from "next/headers";
import { env } from "@/lib/env";
import { PREVIEW_COOKIE, verifyPreview } from "@/lib/preview/token";

/**
 * Whether this request is a dashboard preview of `slug` (phase 6). Draft Mode must be on AND the
 * site-bound preview cookie must name this site: Draft Mode's own cookie has the same value on
 * every site of a build, so on its own it would let one teacher read another's drafts.
 *
 * `draftMode().isEnabled` is read first and is false while prerendering, so public pages keep
 * their static shell; cookies() is only read on real draft requests.
 */
export async function isPreviewOf(slug: string): Promise<boolean> {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return false;
  const token = (await cookies()).get(PREVIEW_COOKIE)?.value;
  return verifyPreview(token, "session", env().BETTER_AUTH_SECRET)?.slug === slug;
}
