import { z } from "zod";

/**
 * Server environment, validated once with zod.
 * Import `env()` from server code only (route handlers, server components, proxy, scripts).
 */

const optionalString = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const hostWithOptionalPort = /^[a-z0-9.-]+(:\d{2,5})?$/;

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // Set by Vercel. `next build` always sets NODE_ENV=production, so deploy checks key off this.
    VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
    PLATFORM_DOMAIN: z
      .string()
      .trim()
      .toLowerCase()
      .regex(hostWithOptionalPort, "PLATFORM_DOMAIN must be a bare host, e.g. tutorsites.lk or localhost:3000"),

    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    DIRECT_URL: optionalString.pipe(z.url({ protocol: /^postgres(ql)?$/ }).optional()),

    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
    GOOGLE_CLIENT_ID: optionalString,
    GOOGLE_CLIENT_SECRET: optionalString,

    STORAGE_DRIVER: z.enum(["local", "r2"]).default("local"),
    R2_ACCOUNT_ID: optionalString,
    R2_ACCESS_KEY_ID: optionalString,
    R2_SECRET_ACCESS_KEY: optionalString,
    R2_BUCKET: optionalString,
    R2_PUBLIC_URL: optionalString,

    LMS_DRIVER: z.enum(["mock", "http"]).default("mock"),
    LMS_BASE_URL: optionalString.pipe(z.url().optional()),
    LMS_HMAC_SECRET: optionalString,

    SEED_DEMO_PASSWORD: optionalString,

    // /dev/* pages (theme gallery). Always on in development; set to 1 to expose on a build (CI, axe).
    ENABLE_DEV_PAGES: z.enum(["0", "1"]).optional(),
  })
  .superRefine((e, ctx) => {
    if (e.STORAGE_DRIVER === "r2") {
      for (const key of ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"] as const) {
        if (!e[key]) ctx.addIssue({ code: "custom", path: [key], message: `${key} is required when STORAGE_DRIVER=r2` });
      }
    }
    if (e.LMS_DRIVER === "http" && !e.LMS_BASE_URL) {
      ctx.addIssue({ code: "custom", path: ["LMS_BASE_URL"], message: "LMS_BASE_URL is required when LMS_DRIVER=http" });
    }
    if (Boolean(e.GOOGLE_CLIENT_ID) !== Boolean(e.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({ code: "custom", path: ["GOOGLE_CLIENT_ID"], message: "Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither" });
    }
    if (e.VERCEL_ENV === "production" && e.PLATFORM_DOMAIN.includes("localhost")) {
      ctx.addIssue({ code: "custom", path: ["PLATFORM_DOMAIN"], message: "PLATFORM_DOMAIN must be the real domain in production" });
    }
  });

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join("\n")}`);
  }
  return result.data;
}

let cached: Env | undefined;

export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

export function devPagesEnabled(e: Env): boolean {
  return e.ENABLE_DEV_PAGES === "1" || (e.NODE_ENV === "development" && e.ENABLE_DEV_PAGES !== "0");
}

/** http for localhost-style domains, https everywhere else. */
export function platformProtocol(platformDomain: string): "http" | "https" {
  const host = platformDomain.split(":")[0];
  return host === "localhost" || host.endsWith(".localhost") ? "http" : "https";
}

export function platformOrigins(platformDomain: string) {
  const protocol = platformProtocol(platformDomain);
  return {
    marketing: `${protocol}://${platformDomain}`,
    app: `${protocol}://app.${platformDomain}`,
    site: (slug: string) => `${protocol}://${slug}.${platformDomain}`,
  };
}
