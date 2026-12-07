import { randomBytes } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { LMS_LOGIN_TTL_S, lmsLoginIdentifier } from "@/lib/auth/lms-login-plugin";
import { env, platformOrigins } from "@/lib/env";

/** A single-use sign-in link for `userId` (see lms-login-plugin.ts); `next` is a dashboard path to open after it. */
export async function createLmsLoginLink(userId: string, next?: string, now = new Date()): Promise<{ url: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + LMS_LOGIN_TTL_S * 1000);
  const ctx = await auth.$context;
  await ctx.internalAdapter.createVerificationValue({ identifier: lmsLoginIdentifier(token), value: userId, expiresAt });
  const fragment = new URLSearchParams({ t: token, ...(next ? { next } : {}) });
  return { url: `${platformOrigins(env().PLATFORM_DOMAIN).app}/welcome#${fragment}`, expiresAt };
}
