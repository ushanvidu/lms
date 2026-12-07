import { createHash } from "node:crypto";
import { z } from "zod";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";

/**
 * One-click sign-in from the LMS (D3). /api/provision issues a single-use token (10 minutes,
 * stored hashed in Verification); the teacher opens app.PLATFORM_DOMAIN/welcome#t=<token>, and
 * that page POSTs the token here, which consumes it and starts a session.
 *
 * The token travels in the URL fragment and is only spent by a POST from the page, so link
 * previews (WhatsApp, email scanners) that fetch the link can't use it up, and it never appears in
 * server or proxy logs.
 */
export const LMS_LOGIN_TTL_S = 10 * 60;

export function lmsLoginIdentifier(token: string): string {
  return `lms-login:${createHash("sha256").update(token).digest("hex")}`;
}

export const lmsLogin = () =>
  ({
    id: "lms-login",
    endpoints: {
      lmsLogin: createAuthEndpoint("/lms-login", { method: "POST", body: z.object({ token: z.string().min(32).max(128) }) }, async (c) => {
        const verification = await c.context.internalAdapter.consumeVerificationValue(lmsLoginIdentifier(c.body.token));
        if (!verification) throw c.error("BAD_REQUEST", { message: "This sign-in link has expired or was already used." });
        const user = await c.context.internalAdapter.findUserById(verification.value);
        if (!user || ("banned" in user && user.banned === true)) throw c.error("FORBIDDEN", { message: "This account can't sign in." });
        const session = await c.context.internalAdapter.createSession(user.id);
        await setSessionCookie(c, { session, user });
        return c.json({ ok: true });
      }),
    },
  }) satisfies BetterAuthPlugin;
