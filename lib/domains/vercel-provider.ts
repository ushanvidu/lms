import { z } from "zod";
import { alternateDomain, relativeRecordName } from "@/lib/domains/names";
import { DomainProviderError, type DnsRecord, type DomainCheck, type DomainProvider } from "@/lib/domains/types";

/**
 * Vercel driver (production, D1): adds the domain to this Vercel project through the REST API and
 * shows the teacher exactly the records Vercel asks for (ownership challenges and the
 * recommended A / CNAME values), never hard-coded ones. Vercel issues the TLS certificate.
 *
 * Endpoints (checked against https://openapi.vercel.sh, 2026-12):
 *   POST   /v10/projects/{project}/domains                 add (409 = used by another project)
 *   GET    /v9/projects/{project}/domains/{domain}          verified + verification challenges
 *   POST   /v9/projects/{project}/domains/{domain}/verify   re-run the ownership check
 *   GET    /v6/domains/{domain}/config                      misconfigured + recommended records
 *   DELETE /v9/projects/{project}/domains/{domain}
 */

export type VercelProviderConfig = {
  token: string;
  projectId: string;
  teamId?: string;
  fetch?: typeof fetch;
};

const API = "https://api.vercel.com";

const projectDomainSchema = z.object({
  name: z.string(),
  apexName: z.string().optional(),
  verified: z.boolean(),
  verification: z.array(z.object({ type: z.string(), domain: z.string(), value: z.string(), reason: z.string().optional() })).optional(),
});
type ProjectDomain = z.infer<typeof projectDomainSchema>;

const configSchema = z.object({
  misconfigured: z.boolean(),
  recommendedIPv4: z.array(z.object({ rank: z.number(), value: z.array(z.string()) })).optional(),
  recommendedCNAME: z.array(z.object({ rank: z.number(), value: z.string() })).optional(),
});

const errorSchema = z.object({ error: z.object({ code: z.string().optional(), message: z.string().optional() }) }).partial();

export function createVercelProvider(config: VercelProviderConfig): DomainProvider {
  const doFetch = config.fetch ?? fetch;
  const project = encodeURIComponent(config.projectId);

  async function call(method: string, path: string, query: Record<string, string> = {}, body?: unknown): Promise<{ status: number; json: unknown }> {
    const url = new URL(path, API);
    for (const [k, v] of Object.entries({ ...query, ...(config.teamId ? { teamId: config.teamId } : {}) })) url.searchParams.set(k, v);
    let res: Response;
    try {
      res = await doFetch(url, {
        method,
        headers: { authorization: `Bearer ${config.token}`, ...(body ? { "content-type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        cache: "no-store",
      });
    } catch (error) {
      throw new DomainProviderError("unavailable", `Vercel API unreachable: ${error instanceof Error ? error.message : String(error)}`);
    }
    const json: unknown = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, json };
  }

  function fail(status: number, json: unknown, action: string): never {
    const message = errorSchema.safeParse(json).data?.error?.message ?? `HTTP ${status}`;
    if (status === 409) throw new DomainProviderError("in-use", `This domain is already connected to another website. (${message})`);
    if (status === 403) throw new DomainProviderError("forbidden", `Vercel refused to ${action} this domain. (${message})`);
    if (status === 400) throw new DomainProviderError("invalid", `Vercel can't use this domain. (${message})`);
    throw new DomainProviderError("unavailable", `Couldn't ${action} the domain right now. (${message})`);
  }

  async function addOne(name: string, redirect?: string): Promise<void> {
    const { status, json } = await call("POST", `/v10/projects/${project}/domains`, {}, redirect ? { name, redirect, redirectStatusCode: 308 } : { name });
    if (status >= 200 && status < 300) return;
    // Already on this project (a retry): fine. The GET below tells the truth.
    if (status === 409 && (await getProjectDomain(name))) return;
    fail(status, json, "add");
  }

  async function getProjectDomain(name: string): Promise<ProjectDomain | null> {
    const { status, json } = await call("GET", `/v9/projects/${project}/domains/${encodeURIComponent(name)}`);
    if (status === 404) return null;
    if (status !== 200) fail(status, json, "check");
    return projectDomainSchema.parse(json);
  }

  async function check(domain: string): Promise<DomainCheck> {
    let pd = await getProjectDomain(domain);
    if (!pd) throw new DomainProviderError("invalid", "The domain is no longer connected to this project. Remove it and add it again.");
    if (!pd.verified) {
      const v = await call("POST", `/v9/projects/${project}/domains/${encodeURIComponent(domain)}/verify`);
      // 400 = still unverified; keep the challenge from the GET.
      if (v.status === 200) pd = { ...pd, ...projectDomainSchema.parse(v.json), verification: pd.verification };
    }
    const cfg = await call("GET", `/v6/domains/${encodeURIComponent(domain)}/config`, { projectIdOrName: config.projectId });
    if (cfg.status !== 200) fail(cfg.status, cfg.json, "check");
    const c = configSchema.parse(cfg.json);

    const apex = pd.apexName ?? domain;
    const records: DnsRecord[] = [];
    const best = <T extends { rank: number }>(list: T[] | undefined) => list?.slice().sort((a, b) => a.rank - b.rank)[0];
    if (domain === apex) {
      const ip = best(c.recommendedIPv4)?.value[0];
      if (ip) records.push({ type: "A", name: "@", host: domain, value: ip, purpose: "routing" });
    } else {
      const cname = best(c.recommendedCNAME)?.value;
      if (cname) records.push({ type: "CNAME", name: relativeRecordName(domain, apex), host: domain, value: cname.replace(/\.$/, ""), purpose: "routing" });
    }
    for (const ch of pd.verified ? [] : (pd.verification ?? [])) {
      const type = ch.type.toUpperCase();
      if (type === "TXT" || type === "CNAME" || type === "A") {
        records.push({ type, name: relativeRecordName(ch.domain, apex), host: ch.domain, value: ch.value, purpose: "ownership" });
      }
    }
    return { ownershipVerified: pd.verified, routingConfigured: !c.misconfigured, records };
  }

  return {
    id: "vercel",
    async add(domain) {
      await addOne(domain);
      // The www/apex twin redirects to the domain the teacher chose. Best effort.
      const twin = alternateDomain(domain);
      if (twin) await addOne(twin, domain).catch((error) => console.warn(`[domains] couldn't add ${twin}`, error instanceof Error ? error.message : error));
      return check(domain);
    },
    check: (domain) => check(domain),
    async remove(domain) {
      for (const name of [domain, alternateDomain(domain)].filter((n): n is string => Boolean(n))) {
        const { status, json } = await call("DELETE", `/v9/projects/${project}/domains/${encodeURIComponent(name)}`);
        if (status !== 404 && (status < 200 || status >= 300)) fail(status, json, "remove");
      }
    },
  };
}
