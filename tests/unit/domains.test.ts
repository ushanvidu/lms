import { describe, expect, it } from "vitest";
import { alternateDomain, isApexDomain, normalizeDomainInput, registrableDomain, relativeRecordName } from "@/lib/domains/names";
import { CHALLENGE_LABEL, createDnsProvider, dnsRecordsFor, ownershipToken, type DnsResolver } from "@/lib/domains/dns-provider";
import { createVercelProvider } from "@/lib/domains/vercel-provider";
import { DomainProviderError, statusFromCheck } from "@/lib/domains/types";
import { customDomainSchema } from "@/lib/validation/domain";

describe("domain names", () => {
  it.each([
    ["kavindumaths.lk", "kavindumaths.lk"],
    ["  https://WWW.KavinduMaths.lk/classes?x=1 ", "www.kavindumaths.lk"],
    ["kavindumaths.lk:443", "kavindumaths.lk"],
    ["kavindumaths.lk.", "kavindumaths.lk"],
    ["not a domain", null],
    ["localhost", null],
    ["", null],
  ])("normalizeDomainInput(%j) -> %j", (input, expected) => {
    expect(normalizeDomainInput(input)).toBe(expected);
  });

  it("converts Unicode (Sinhala, Tamil) names to punycode", () => {
    expect(normalizeDomainInput("කවිඳු.lk")).toMatch(/^xn--[a-z0-9-]+\.lk$/);
    expect(normalizeDomainInput("கணிதம்.lk")).toMatch(/^xn--[a-z0-9-]+\.lk$/);
  });

  it("finds the registrable domain, including Sri Lankan second-level names", () => {
    expect(registrableDomain("kavindumaths.lk")).toBe("kavindumaths.lk");
    expect(registrableDomain("www.kavindumaths.lk")).toBe("kavindumaths.lk");
    expect(registrableDomain("kavindu.edu.lk")).toBe("kavindu.edu.lk");
    expect(registrableDomain("maths.kavindu.edu.lk")).toBe("kavindu.edu.lk");
    expect(registrableDomain("classes.kavindu.co.uk")).toBe("kavindu.co.uk");
    expect(isApexDomain("kavindu.edu.lk")).toBe(true);
    expect(isApexDomain("www.kavindu.edu.lk")).toBe(false);
    expect(isApexDomain("maths.example.com", "maths.example.com")).toBe(true);
  });

  it("pairs a domain with its www/apex twin only", () => {
    expect(alternateDomain("kavindumaths.lk")).toBe("www.kavindumaths.lk");
    expect(alternateDomain("www.kavindumaths.lk")).toBe("kavindumaths.lk");
    expect(alternateDomain("kavindu.edu.lk")).toBe("www.kavindu.edu.lk");
    expect(alternateDomain("maths.kavindu.lk")).toBeNull();
  });

  it("names records relative to the zone", () => {
    expect(relativeRecordName("kavindu.lk", "kavindu.lk")).toBe("@");
    expect(relativeRecordName("www.kavindu.lk", "kavindu.lk")).toBe("www");
    expect(relativeRecordName("_x.maths.kavindu.lk", "kavindu.lk")).toBe("_x.maths");
  });
});

describe("customDomainSchema", () => {
  const schema = customDomainSchema("tutorsites.lk");
  it("accepts and normalises real domains", () => {
    expect(schema.parse("https://www.KavinduMaths.lk/")).toBe("www.kavindumaths.lk");
  });
  it.each(["tutorsites.lk", "kavindu.tutorsites.lk", "x.vercel.app", "kavindu.test", "site.localhost", "10.1.1.1", "nope"])("rejects %s", (value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });
});

describe("statusFromCheck", () => {
  it("needs ownership, and routing unless it can't be checked", () => {
    expect(statusFromCheck({ ownershipVerified: true, routingConfigured: true, records: [] })).toBe("VERIFIED");
    expect(statusFromCheck({ ownershipVerified: true, routingConfigured: null, records: [] })).toBe("VERIFIED");
    expect(statusFromCheck({ ownershipVerified: true, routingConfigured: false, records: [] })).toBe("PENDING");
    expect(statusFromCheck({ ownershipVerified: false, routingConfigured: true, records: [] })).toBe("PENDING");
  });
});

describe("dns provider", () => {
  const config = { secret: "s".repeat(32), targetIpv4: "203.0.113.10", targetCname: "sites.tutorsites.lk" };
  const token = ownershipToken(config.secret, "site_1", "kavindumaths.lk");

  it("asks for A on the apex, CNAME on www and a TXT challenge", () => {
    const records = dnsRecordsFor("kavindumaths.lk", "site_1", config);
    expect(records).toEqual([
      { type: "A", name: "@", host: "kavindumaths.lk", value: "203.0.113.10", purpose: "routing" },
      { type: "CNAME", name: "www", host: "www.kavindumaths.lk", value: "sites.tutorsites.lk", purpose: "routing" },
      { type: "TXT", name: CHALLENGE_LABEL, host: `${CHALLENGE_LABEL}.kavindumaths.lk`, value: `tutorsites-verify=${token}`, purpose: "ownership" },
    ]);
    // The token is tied to the site: another site can't reuse the record.
    expect(ownershipToken(config.secret, "site_2", "kavindumaths.lk")).not.toBe(token);
  });

  function resolver(zone: { txt?: Record<string, string[][]>; a?: Record<string, string[]>; cname?: Record<string, string[]> }): DnsResolver {
    const miss = () => Object.assign(new Error("ENOTFOUND"), { code: "ENOTFOUND" });
    return {
      resolveTxt: async (n) => zone.txt?.[n] ?? Promise.reject(miss()),
      resolve4: async (n) => zone.a?.[n] ?? Promise.reject(miss()),
      resolveCname: async (n) => zone.cname?.[n] ?? Promise.reject(miss()),
    };
  }

  it("verifies once the TXT and A records are in place (www is optional)", async () => {
    const pending = createDnsProvider({ ...config, resolver: resolver({}) });
    expect(statusFromCheck(await pending.check("kavindumaths.lk", "site_1"))).toBe("PENDING");

    const live = createDnsProvider({
      ...config,
      // TXT values can arrive split into chunks.
      resolver: resolver({ txt: { [`${CHALLENGE_LABEL}.kavindumaths.lk`]: [["tutorsites-verify=", token]] }, a: { "kavindumaths.lk": ["203.0.113.10"] } }),
    });
    const check = await live.check("kavindumaths.lk", "site_1");
    expect(check).toMatchObject({ ownershipVerified: true, routingConfigured: true });
    expect(statusFromCheck(check)).toBe("VERIFIED");
  });

  it("does not verify a record pointing somewhere else", async () => {
    const p = createDnsProvider({
      ...config,
      resolver: resolver({ txt: { [`${CHALLENGE_LABEL}.kavindumaths.lk`]: [[`tutorsites-verify=${token}`]] }, a: { "kavindumaths.lk": ["198.51.100.1"] } }),
    });
    expect(await p.check("kavindumaths.lk", "site_1")).toMatchObject({ ownershipVerified: true, routingConfigured: false });
  });

  it("checks only ownership when no routing target is configured", async () => {
    const p = createDnsProvider({ secret: config.secret, resolver: resolver({}) });
    const check = await p.check("kavindumaths.lk", "site_1");
    expect(check.records.map((r) => r.type)).toEqual(["TXT"]);
    expect(check.routingConfigured).toBeNull();
  });
});

describe("vercel provider", () => {
  type Call = { method: string; url: string; body: unknown };
  function fakeVercel(routes: Record<string, { status: number; json?: unknown }>) {
    const calls: Call[] = [];
    const fetchImpl = (async (input: URL | RequestInfo, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = init?.method ?? "GET";
      calls.push({ method, url: url.toString(), body: init?.body ? JSON.parse(String(init.body)) : undefined });
      const r = routes[`${method} ${url.pathname}`] ?? { status: 404, json: { error: { message: "not found" } } };
      return new Response(r.json === undefined ? null : JSON.stringify(r.json), { status: r.status });
    }) as typeof fetch;
    return { calls, provider: createVercelProvider({ token: "tok", projectId: "prj_1", teamId: "team_1", fetch: fetchImpl }) };
  }

  it("adds the domain and its www twin, and shows Vercel's own records", async () => {
    const { calls, provider } = fakeVercel({
      "POST /v10/projects/prj_1/domains": { status: 200, json: { name: "kavindumaths.lk", verified: false } },
      "GET /v9/projects/prj_1/domains/kavindumaths.lk": {
        status: 200,
        json: { name: "kavindumaths.lk", apexName: "kavindumaths.lk", verified: false, verification: [{ type: "TXT", domain: "_vercel.kavindumaths.lk", value: "vc-domain-verify=abc", reason: "pending_domain_verification" }] },
      },
      "POST /v9/projects/prj_1/domains/kavindumaths.lk/verify": { status: 400, json: { error: { code: "domain_not_verified" } } },
      "GET /v6/domains/kavindumaths.lk/config": { status: 200, json: { misconfigured: true, recommendedIPv4: [{ rank: 1, value: ["216.150.1.1"] }], recommendedCNAME: [] } },
    });
    const check = await provider.add("kavindumaths.lk", "site_1");
    expect(check).toEqual({
      ownershipVerified: false,
      routingConfigured: false,
      records: [
        { type: "A", name: "@", host: "kavindumaths.lk", value: "216.150.1.1", purpose: "routing" },
        { type: "TXT", name: "_vercel", host: "_vercel.kavindumaths.lk", value: "vc-domain-verify=abc", purpose: "ownership" },
      ],
    });
    const adds = calls.filter((c) => c.method === "POST" && c.url.includes("/v10/"));
    expect(adds.map((c) => c.body)).toEqual([{ name: "kavindumaths.lk" }, { name: "www.kavindumaths.lk", redirect: "kavindumaths.lk", redirectStatusCode: 308 }]);
    expect(calls.every((c) => new URL(c.url).searchParams.get("teamId") === "team_1")).toBe(true);
  });

  it("uses the recommended CNAME for a subdomain and reports a live domain", async () => {
    const { provider } = fakeVercel({
      "GET /v9/projects/prj_1/domains/maths.kavindu.com": { status: 200, json: { name: "maths.kavindu.com", apexName: "kavindu.com", verified: true } },
      "GET /v6/domains/maths.kavindu.com/config": { status: 200, json: { misconfigured: false, recommendedCNAME: [{ rank: 2, value: "b.example." }, { rank: 1, value: "a.vercel-dns-0.com." }] } },
    });
    const check = await provider.check("maths.kavindu.com", "site_1");
    expect(check.records).toEqual([{ type: "CNAME", name: "maths", host: "maths.kavindu.com", value: "a.vercel-dns-0.com", purpose: "routing" }]);
    expect(statusFromCheck(check)).toBe("VERIFIED");
  });

  it("maps a domain owned by another project to an in-use error", async () => {
    const { provider } = fakeVercel({ "POST /v10/projects/prj_1/domains": { status: 409, json: { error: { code: "domain_already_in_use", message: "in use" } } } });
    await expect(provider.add("taken.lk", "site_1")).rejects.toMatchObject({ code: "in-use" } satisfies Partial<DomainProviderError>);
  });

  it("treats removing a domain that is already gone as success", async () => {
    const { calls, provider } = fakeVercel({});
    await expect(provider.remove("kavindumaths.lk")).resolves.toBeUndefined();
    expect(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`)).toEqual([
      "DELETE /v9/projects/prj_1/domains/kavindumaths.lk",
      "DELETE /v9/projects/prj_1/domains/www.kavindumaths.lk",
    ]);
  });
});
