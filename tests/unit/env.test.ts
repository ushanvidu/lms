import { describe, expect, it } from "vitest";
import { parseEnv, platformOrigins, platformProtocol } from "@/lib/env";

const base = {
  PLATFORM_DOMAIN: "localhost:3000",
  DATABASE_URL: "postgresql://u:p@localhost:5434/db",
  BETTER_AUTH_SECRET: "x".repeat(32),
};

describe("parseEnv", () => {
  it("accepts the minimal dev environment and applies defaults", () => {
    const env = parseEnv(base);
    expect(env.STORAGE_DRIVER).toBe("local");
    expect(env.LMS_DRIVER).toBe("mock");
    expect(env.DIRECT_URL).toBeUndefined();
  });

  it("allows a local production build (next build sets NODE_ENV=production)", () => {
    expect(() => parseEnv({ ...base, NODE_ENV: "production" })).not.toThrow();
  });

  it("treats empty optional values as unset", () => {
    expect(parseEnv({ ...base, GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", DIRECT_URL: "" }).GOOGLE_CLIENT_ID).toBeUndefined();
    expect(parseEnv({ ...base, LMS_HMAC_SECRET: "" }).LMS_HMAC_SECRET).toBeUndefined();
  });

  it.each([
    [{ BETTER_AUTH_SECRET: "short" }, "BETTER_AUTH_SECRET"],
    [{ DATABASE_URL: "mysql://u:p@h/db" }, "DATABASE_URL"],
    [{ PLATFORM_DOMAIN: "https://tutorsites.lk" }, "PLATFORM_DOMAIN"],
    [{ STORAGE_DRIVER: "r2" }, "R2_BUCKET"],
    [{ LMS_HMAC_SECRET: "too-short" }, "LMS_HMAC_SECRET"],
    [{ LMS_DRIVER: "http" }, "LMS_BASE_URL"],
    [{ GOOGLE_CLIENT_ID: "id-only" }, "GOOGLE_CLIENT_ID"],
    [{ VERCEL_ENV: "production" }, "PLATFORM_DOMAIN"],
    [{ VERCEL_ENV: "production", PLATFORM_DOMAIN: "tutorsites.lk", CRON_SECRET: "a-cron-secret-of-16+" }, "SUPPORT_EMAIL"],
    [{ VERCEL_ENV: "production", PLATFORM_DOMAIN: "tutorsites.lk", SUPPORT_EMAIL: "help@example.com" }, "CRON_SECRET"],
    [{ TURNSTILE_SITE_KEY: "site-key-only" }, "TURNSTILE_SITE_KEY"],
  ])("rejects %o", (override, field) => {
    expect(() => parseEnv({ ...base, ...override })).toThrow(field);
  });
});

describe("platform origins", () => {
  it("uses http for localhost and https otherwise", () => {
    expect(platformProtocol("localhost:3000")).toBe("http");
    expect(platformProtocol("tutorsites.lk")).toBe("https");
    expect(platformOrigins("tutorsites.lk")).toMatchObject({
      marketing: "https://tutorsites.lk",
      app: "https://app.tutorsites.lk",
    });
    expect(platformOrigins("localhost:3000").site("kavindu-maths")).toBe("http://kavindu-maths.localhost:3000");
  });
});
