import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { prisma } from "@/lib/db/client";
import { env, platformOrigins } from "@/lib/env";
import { PLATFORM_ROLES } from "@/lib/auth/roles";
import { lmsLogin } from "@/lib/auth/lms-login-plugin";

const e = env();
const origins = platformOrigins(e.PLATFORM_DOMAIN);

/**
 * Better Auth. Sessions belong to the dashboard host (app.PLATFORM_DOMAIN) only;
 * teacher sites never read or set auth cookies.
 *
 * One-click handoff from the LMS: /api/provision returns a single-use login link (lms-login-plugin.ts).
 */
export const auth = betterAuth({
  appName: "TutorSites",
  baseURL: origins.app,
  secret: e.BETTER_AUTH_SECRET,
  trustedOrigins: [origins.app, origins.marketing],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  socialProviders:
    e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: e.GOOGLE_CLIENT_ID, clientSecret: e.GOOGLE_CLIENT_SECRET } }
      : {},
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh daily
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
  plugins: [
    admin({ defaultRole: PLATFORM_ROLES.USER, adminRoles: [PLATFORM_ROLES.SUPER_ADMIN] }),
    lmsLogin(),
    nextCookies(), // must stay last: lets server actions set auth cookies
  ],
});

export const googleSignInEnabled = Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET);

export type AuthSession = typeof auth.$Infer.Session;
