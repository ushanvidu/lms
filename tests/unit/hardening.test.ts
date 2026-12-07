import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { contentSecurityPolicy, securityHeaders, type SecurityOptions } from "@/lib/security/headers";
import { cleanText, sanitizeInput } from "@/lib/validation/sanitize";
import { turnstileSiteKey, verifyTurnstile } from "@/lib/security/turnstile";
import { buildReport, redact } from "@/lib/monitoring/report";
import { checkPdf, MediaError } from "@/lib/media/process";
import { readBodyLimited } from "@/lib/http/body";
import { describeAction, describeActor } from "@/lib/dashboard/activity";
import { tlsAllowed } from "@/lib/tenancy/tls";
import { renderConsentForm } from "@/lib/legal/consent";
import { sitePrivacyNotice } from "@/lib/legal/site-privacy";
import { parseEnv } from "@/lib/env";
import type { SiteHostRecord } from "@/lib/tenancy/route";
import { hostCacheTtl } from "@/lib/tenancy/route";

const prod: SecurityOptions = { platformDomain: "tutorsites.lk", dev: false, https: true, assetOrigin: "https://files.tutorsites.lk/x", turnstile: true };
const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("security headers", () => {
  it("lets only the dashboard frame a teacher site", () => {
    const csp = contentSecurityPolicy("site", prod);
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'self' https://app.tutorsites.lk");
    expect(directive(contentSecurityPolicy("dashboard", prod), "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(securityHeaders("dashboard", prod)["x-frame-options"]).toBe("DENY");
    expect(securityHeaders("site", prod)["x-frame-options"]).toBeUndefined();
  });

  it("allows only the hosts each surface uses", () => {
    const site = contentSecurityPolicy("site", prod);
    expect(directive(site, "script-src")).toBe("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com");
    expect(directive(site, "frame-src")).toBe("frame-src https://www.youtube-nocookie.com https://challenges.cloudflare.com");
    expect(directive(site, "img-src")).toContain("https://files.tutorsites.lk");
    expect(site).toContain("object-src 'none'");
    expect(site).toContain("base-uri 'none'");
    expect(site).toContain("form-action 'self'");
    expect(directive(contentSecurityPolicy("dashboard", prod), "frame-src")).toBe("frame-src https://*.tutorsites.lk");
    expect(directive(contentSecurityPolicy("platform", prod), "frame-src")).toBe("frame-src 'none'");
    // Without Turnstile keys, Cloudflare isn't allowed at all.
    expect(contentSecurityPolicy("site", { ...prod, turnstile: false })).not.toContain("cloudflare");
  });

  it("allows eval only in next dev and upgrades requests only over https", () => {
    const dev = contentSecurityPolicy("site", { ...prod, dev: true, https: false, platformDomain: "localhost:3100" });
    expect(directive(dev, "script-src")).toContain("'unsafe-eval'");
    expect(directive(dev, "frame-ancestors")).toBe("frame-ancestors 'self' http://app.localhost:3100");
    expect(dev).not.toContain("upgrade-insecure-requests");
    expect(directive(contentSecurityPolicy("site", prod), "script-src")).not.toContain("unsafe-eval");
  });

  it("sends HSTS with subdomains on our hosts only", () => {
    expect(securityHeaders("site", prod)["strict-transport-security"]).toBe("max-age=63072000; includeSubDomains");
    expect(securityHeaders("site", { ...prod, customDomain: true })["strict-transport-security"]).toBe("max-age=31536000");
    expect(securityHeaders("site", { ...prod, https: false })["strict-transport-security"]).toBeUndefined();
    expect(securityHeaders("platform", prod)["x-content-type-options"]).toBe("nosniff");
  });
});

describe("input sanitisation", () => {
  it("removes control and bidi override characters but keeps Sinhala joiners", () => {
    expect(cleanText("Kavindu\u0000 ‮gnp.exe")).toBe("Kavindu gnp.exe");
    expect(cleanText("a⁦b⁩c﻿")).toBe("abc");
    const shri = "ශ්‍රී";
    expect(cleanText(shri)).toBe(shri);
    expect(cleanText("one\r\ntwo\rthree four")).toBe("one\ntwo\nthree\nfour");
    expect(cleanText("tab\tkept")).toBe("tab\tkept");
  });

  it("normalises to NFC", () => {
    expect(cleanText("é")).toBe("é");
    expect(cleanText("ේ")).toBe("ේ"); // Sinhala kombuva + al-lakuna = kombu deka
  });

  it("cleans nested inputs and drops prototype keys", () => {
    const input = JSON.parse('{"name":"A\\u0007","list":[{"x":"\\u202Ey"}],"n":3,"ok":true,"__proto__":{"admin":true}}') as unknown;
    const out = sanitizeInput(input) as Record<string, unknown>;
    expect(out).toEqual({ name: "A", list: [{ x: "y" }], n: 3, ok: true });
    expect(({} as Record<string, unknown>).admin).toBeUndefined();
  });
});

describe("Turnstile", () => {
  const e = { TURNSTILE_SITE_KEY: "site-key", TURNSTILE_CUSTOM_DOMAINS: undefined };

  it("shows the widget on subdomains, and on custom domains only when allowed", () => {
    expect(turnstileSiteKey(e, false)).toBe("site-key");
    expect(turnstileSiteKey(e, true)).toBeNull();
    expect(turnstileSiteKey({ ...e, TURNSTILE_CUSTOM_DOMAINS: "1" }, true)).toBe("site-key");
    expect(turnstileSiteKey({ TURNSTILE_SITE_KEY: undefined, TURNSTILE_CUSTOM_DOMAINS: "1" }, false)).toBeNull();
  });

  const reply = (status: number, body: unknown) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
  const opts = (fetchImpl: typeof fetch) => ({ secret: "s", action: "enquiry" as const, remoteIp: "1.2.3.4", fetchImpl });

  it("accepts a valid token for the right action", async () => {
    const f = reply(200, { success: true, action: "enquiry" });
    expect(await verifyTurnstile("tok", opts(f))).toEqual({ ok: true });
    const body = f.mock.calls[0]?.[1]?.body as URLSearchParams;
    expect(body.get("response")).toBe("tok");
    expect(body.get("remoteip")).toBe("1.2.3.4");
  });

  it("rejects missing tokens, failed checks and tokens for another form", async () => {
    expect(await verifyTurnstile(null, opts(reply(200, {})))).toEqual({ ok: false, reason: "missing" });
    expect(await verifyTurnstile("tok", opts(reply(200, { success: false, "error-codes": ["invalid-input-response"] })))).toEqual({ ok: false, reason: "rejected" });
    expect(await verifyTurnstile("tok", opts(reply(200, { success: true, action: "resource" })))).toEqual({ ok: false, reason: "rejected" });
  });

  it("reports Cloudflare's own failures as unavailable", async () => {
    expect(await verifyTurnstile("tok", opts(reply(503, {})))).toEqual({ ok: false, reason: "unavailable" });
    expect(await verifyTurnstile("tok", opts(reply(200, { success: false, "error-codes": ["internal-error"] })))).toEqual({ ok: false, reason: "unavailable" });
    const down = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await verifyTurnstile("tok", opts(down))).toEqual({ ok: false, reason: "unavailable" });
  });
});

describe("error reports", () => {
  it("masks personal data and secrets", () => {
    expect(redact("lead for kamal@example.com 077 123 4567 +94771234567")).toBe("lead for [email] [number] [number]");
    expect(redact("GET /api/preview?token=abc.def&path=/")).toBe("GET /api/preview?token=[redacted]&path=/");
    expect(redact("published 2026-12-07 version 12")).toBe("published 2026-12-07 version 12");
  });

  it("keeps the path without its query string, and the digest", () => {
    const error = Object.assign(new Error("boom for a@b.co"), { digest: "123" });
    const r = buildReport(error, { source: "next.render", path: "/welcome?t=secret", method: "GET" }, new Date("2026-12-07T00:00:00Z"), { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_SHA: "abcdef1234567890" });
    expect(r).toMatchObject({ source: "next.render", message: "boom for [email]", digest: "123", path: "/welcome", method: "GET", release: "abcdef123456", environment: "production" });
    expect(JSON.stringify(r)).not.toContain("secret");
  });

  it("reports values that aren't errors", () => {
    expect(buildReport("plain", { source: "x" }, new Date(0), {})).toMatchObject({ name: "string", message: "plain", environment: "development" });
  });
});

describe("uploads", () => {
  const pdf = (body: string) => new TextEncoder().encode(`%PDF-1.7\n${body}\n%%EOF\n`);

  it("accepts a plain PDF and refuses scripts, attachments and other files", () => {
    expect(() => checkPdf(pdf("1 0 obj << /Type /Catalog >> endobj"))).not.toThrow();
    expect(() => checkPdf(pdf("<< /S /JavaScript /JS (app.alert(1)) >>"))).toThrow(MediaError);
    expect(() => checkPdf(pdf("<< /Type /EmbeddedFile >>"))).toThrow(MediaError);
    expect(() => checkPdf(pdf("<< /S /Launch /F (cmd.exe) >>"))).toThrow(MediaError);
    expect(() => checkPdf(pdf("<< /JSON (fine) >>"))).not.toThrow();
    expect(() => checkPdf(new TextEncoder().encode("<html>"))).toThrow(MediaError);
    expect(() => checkPdf(new TextEncoder().encode("%PDF-1.7\ntruncated"))).toThrow(MediaError);
  });

  it("stops reading a body past the limit, with or without Content-Length", async () => {
    const chunked = (sizes: number[]) =>
      new Request("http://x/", {
        method: "POST",
        body: new ReadableStream<Uint8Array>({
          start(c) {
            for (const n of sizes) c.enqueue(new Uint8Array(n));
            c.close();
          },
        }),
        duplex: "half",
      } as RequestInit & { duplex: "half" });
    expect(await readBodyLimited(chunked([600, 600]), 1000)).toBeNull();
    expect((await readBodyLimited(chunked([400, 400]), 1000))?.byteLength).toBe(800);
    expect(await readBodyLimited(new Request("http://x/", { method: "POST", body: "x".repeat(10), headers: { "content-length": "5000" } }), 1000)).toBeNull();
  });
});

describe("activity log", () => {
  /** Every literal audit action written anywhere in the code has a plain-English label. */
  it("has a label for every action the code writes", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (name === "generated" || name === "node_modules") continue;
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx)$/.test(name)) files.push(path);
      }
    };
    walk("lib");
    walk("app");
    const actions = new Set<string>();
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/(?:action|auditAction): "((?:site|edit|post|asset|lead|checklist|domain|admin|lms)\.[a-z.]+)"/g)) actions.add(m[1]!);
      for (const m of text.matchAll(/writePlatformAudit\([^,]+, "([a-z.]+)"/g)) actions.add(m[1]!);
    }
    for (const kind of ["class", "venue", "result", "testimonial", "resource", "video", "gallery", "faq"]) for (const op of ["create", "update", "delete", "reorder"]) actions.add(`edit.${kind}.${op}`);
    for (const op of ["create", "update", "delete", "reorder"]) actions.add(`post.${op}`);
    actions.add("lms.class.updated").add("lms.class.removed").add("admin.suspend").add("admin.unsuspend");
    expect(actions.size).toBeGreaterThan(30);
    const missing = [...actions].filter((a) => describeAction(a) === a);
    expect(missing).toEqual([]);
  });

  it("names who did it, including support staff", () => {
    expect(describeActor({ action: "edit.settings.theme", actorName: "Kavindu", impersonatorName: null })).toBe("Kavindu");
    expect(describeActor({ action: "edit.settings.theme", actorName: "Kavindu", impersonatorName: "Admin" })).toBe("Admin (Tecla support, as Kavindu)");
    expect(describeActor({ action: "lms.plan", actorName: null, impersonatorName: null })).toBe("LMS");
  });
});

describe("on-demand TLS (VPS)", () => {
  const site = (over: Partial<SiteHostRecord> = {}): SiteHostRecord => ({ slug: "kavindu", status: "ACTIVE", published: true, customDomain: null, domainStatus: "NONE", ...over });
  const lookup = {
    bySlug: async (slug: string) => (slug === "kavindu" ? site() : null),
    byDomain: async (d: string) => (d === "kavindu.lk" || d === "www.kavindu.lk" ? site({ customDomain: "kavindu.lk", domainStatus: "PENDING" }) : d === "old.lk" ? site({ customDomain: null }) : null),
  };

  it("issues certificates only for our hosts, real sites and connected domains", async () => {
    expect(await tlsAllowed("tutorsites.lk", "tutorsites.lk", lookup)).toBe(true);
    expect(await tlsAllowed("app.tutorsites.lk", "tutorsites.lk", lookup)).toBe(true);
    expect(await tlsAllowed("kavindu.tutorsites.lk", "tutorsites.lk", lookup)).toBe(true);
    expect(await tlsAllowed("nobody.tutorsites.lk", "tutorsites.lk", lookup)).toBe(false);
    expect(await tlsAllowed("kavindu.lk", "tutorsites.lk", lookup)).toBe(true);
    expect(await tlsAllowed("www.kavindu.lk", "tutorsites.lk", lookup)).toBe(true);
    expect(await tlsAllowed("old.lk", "tutorsites.lk", lookup)).toBe(false);
    expect(await tlsAllowed("random.com", "tutorsites.lk", lookup)).toBe(false);
    expect(await tlsAllowed("a.b.tutorsites.lk", "tutorsites.lk", lookup)).toBe(false);
  });
});

describe("proxy host cache", () => {
  const rec = (over: Partial<SiteHostRecord>): SiteHostRecord => ({ slug: "a", status: "ACTIVE", published: true, customDomain: null, domainStatus: "NONE", ...over });
  it("keeps sites that aren't served yet only briefly, so a first publish shows within seconds", () => {
    expect(hostCacheTtl(rec({}))).toBe(30_000);
    expect(hostCacheTtl(rec({ status: "DRAFT", published: false }))).toBe(3_000);
    expect(hostCacheTtl(rec({ published: false }))).toBe(3_000);
    expect(hostCacheTtl(null)).toBe(10_000);
  });
});

describe("legal texts", () => {
  it("escapes the teacher's name in the printable consent form", () => {
    const html = renderConsentForm({ locale: "si", teacher: "<script>x</script>", site: "kavindu.tutorsites.lk", languageHref: (l) => `?lang=${l}` });
    expect(html).not.toContain("<script>x");
    expect(html).toContain("&lt;script&gt;x&lt;/script&gt;");
    expect(html).toContain('lang="si"');
    expect(html).toContain('href="?lang=ta"');
  });

  it("has the same privacy sections in every language, with the teacher's name filled in", () => {
    const en = sitePrivacyNotice("en", "Kavindu Perera");
    for (const locale of ["si", "ta"] as const) expect(sitePrivacyNotice(locale, "Kavindu").sections).toHaveLength(en.sections.length);
    expect(en.sections[0]?.body).toContain("Kavindu Perera");
    expect(JSON.stringify(en)).not.toContain("{teacher}");
  });
});

describe("phase 8 environment", () => {
  const base = { PLATFORM_DOMAIN: "localhost:3000", DATABASE_URL: "postgresql://u:p@localhost:5434/db", BETTER_AUTH_SECRET: "x".repeat(32) };
  it("needs both Turnstile keys or neither, and a long cron secret", () => {
    expect(() => parseEnv({ ...base, TURNSTILE_SITE_KEY: "k" })).toThrow(/TURNSTILE_SITE_KEY/);
    expect(parseEnv({ ...base, TURNSTILE_SITE_KEY: "k", TURNSTILE_SECRET_KEY: "s" }).TURNSTILE_SITE_KEY).toBe("k");
    expect(() => parseEnv({ ...base, CRON_SECRET: "short" })).toThrow(/CRON_SECRET/);
    expect(() => parseEnv({ ...base, ERROR_WEBHOOK_URL: "http://insecure.example" })).toThrow(/ERROR_WEBHOOK_URL/);
  });
});
