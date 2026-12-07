import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireSiteAccess } from "@/lib/auth/access";
import { domainView, type DomainView } from "@/lib/domains/service";
import { connectDomainAction, checkDomainAction, disconnectDomainAction } from "@/lib/actions/domain";
import { env, platformOrigins } from "@/lib/env";
import { ActionForm } from "@/components/dashboard/action-form";

export const metadata: Metadata = { title: "Custom domain" };

/** Connect, check and remove a custom domain (phase 4; phase 6 restyles it with shadcn/ui). */
export default function DomainPage({ params }: PageProps<"/dashboard/sites/[siteId]/domain">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link href="/" className="text-sm underline">
        ← Your sites
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">Custom domain</h1>
      <Suspense fallback={<p className="mt-6 text-neutral-500">Loading…</p>}>
        <DomainPanel params={params} />
      </Suspense>
    </main>
  );
}

const STATUS_LABEL: Record<DomainView["status"], { text: string; className: string }> = {
  NONE: { text: "Not connected", className: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" },
  PENDING: { text: "Waiting for DNS", className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
  VERIFIED: { text: "Live", className: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" },
  FAILED: { text: "Failed", className: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200" },
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" });

async function DomainPanel({ params }: { params: PageProps<"/dashboard/sites/[siteId]/domain">["params"] }) {
  const { siteId } = await params;
  await requireSiteAccess(siteId, ["OWNER"]);
  const view = await domainView(siteId);
  const freeAddress = platformOrigins(env().PLATFORM_DOMAIN).site(view.slug).replace(/^https?:\/\//, "");
  const label = STATUS_LABEL[view.status];

  return (
    <div className="mt-6 space-y-8">
      <p className="text-neutral-600 dark:text-neutral-300">
        Your site is always available at <strong>{freeAddress}</strong>. Connect a domain you own (for example <em>kavindumaths.lk</em>) and, once it
        is verified, visitors to {freeAddress} are sent there automatically.
      </p>

      {!view.allowed && !view.domain ? (
        <p className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          Custom domains are part of the Pro plan. Upgrade from the LMS to connect your own domain.
        </p>
      ) : null}

      {view.allowed && !view.domain ? (
        <ActionForm action={connectDomainAction} siteId={siteId} submitLabel="Connect domain" pendingLabel="Connecting…">
          <label htmlFor="domain" className="sr-only">
            Domain
          </label>
          <input
            id="domain"
            name="domain"
            required
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="kavindumaths.lk"
            className="min-w-64 flex-1 rounded-md border border-neutral-300 bg-transparent px-3 py-1.5 dark:border-neutral-700"
          />
        </ActionForm>
      ) : null}

      {view.domain ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold">{view.domain}</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${label.className}`}>{label.text}</span>
          </div>
          <p className="text-sm text-neutral-500">
            {view.checkedAt ? `Last checked ${dateFormat.format(view.checkedAt)}.` : null}
            {view.verifiedAt ? ` Live since ${dateFormat.format(view.verifiedAt)}.` : null}
          </p>
          {view.problem ? <p className="text-sm text-red-700 dark:text-red-400">{view.problem}</p> : null}

          {view.status !== "VERIFIED" ? (
            <div className="space-y-3">
              <p className="text-sm">
                Sign in where you bought the domain, open its <strong>DNS settings</strong> and add these records. Leave your other records (email,
                for example) as they are. Changes usually show up within an hour, sometimes up to a day.
              </p>
              <RecordsTable view={view} />
            </div>
          ) : (
            <p className="text-sm">
              Visitors to <strong>{freeAddress}</strong> now go to{" "}
              <a className="underline" href={`https://${view.domain}`}>
                {view.domain}
              </a>
              .
            </p>
          )}

          <div className="flex flex-wrap items-start gap-3">
            <ActionForm action={checkDomainAction} siteId={siteId} submitLabel="Check now" pendingLabel="Checking…" variant="secondary" />
            <ActionForm
              action={disconnectDomainAction}
              siteId={siteId}
              submitLabel="Remove domain"
              pendingLabel="Removing…"
              variant="danger"
              confirm={`Remove ${view.domain}? Your site goes back to ${freeAddress}.`}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}

function RecordsTable({ view }: { view: DomainView }) {
  if (view.records.length === 0) {
    return <p className="text-sm text-neutral-500">No DNS records are needed on this server. Press “Check now”.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-md border border-neutral-200 dark:border-neutral-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-neutral-50 text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300">
          <tr>
            <th className="px-3 py-2 font-medium">Type</th>
            <th className="px-3 py-2 font-medium">Name / Host</th>
            <th className="px-3 py-2 font-medium">Value</th>
            <th className="px-3 py-2 font-medium">Why</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {view.records.map((r) => (
            <tr key={`${r.type}:${r.host}:${r.value}`}>
              <td className="px-3 py-2 font-mono">{r.type}</td>
              <td className="px-3 py-2 font-mono" title={r.host}>
                {r.name}
              </td>
              <td className="break-all px-3 py-2 font-mono">{r.value}</td>
              <td className="px-3 py-2 text-neutral-500">{r.purpose === "routing" ? "Sends visitors to your site" : "Proves the domain is yours"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
