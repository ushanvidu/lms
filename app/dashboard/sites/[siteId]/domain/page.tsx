import { Suspense } from "react";
import type { Metadata } from "next";
import { requireSiteAccess } from "@/lib/auth/access";
import { domainView, type DomainView } from "@/lib/domains/service";
import { connectDomainAction, checkDomainAction, disconnectDomainAction } from "@/lib/actions/domain";
import { env, platformOrigins } from "@/lib/env";
import { ActionForm } from "@/components/dashboard/action-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";

export const metadata: Metadata = { title: "Custom domain" };

/** Connect, check and remove a custom domain (owners only, Pro plan). */
export default function DomainPage({ params }: PageProps<"/dashboard/sites/[siteId]/domain">) {
  return (
    <>
      <PageHeader title="Custom domain" description="Use a domain you own, such as kavindumaths.lk, instead of the free address." />
      <Suspense fallback={<PageSkeleton />}>
        <DomainPanel params={params} />
      </Suspense>
    </>
  );
}

const STATUS_LABEL: Record<DomainView["status"], { text: string; variant: "secondary" | "warning" | "success" | "destructive" }> = {
  NONE: { text: "Not connected", variant: "secondary" },
  PENDING: { text: "Waiting for DNS", variant: "warning" },
  VERIFIED: { text: "Live", variant: "success" },
  FAILED: { text: "Failed", variant: "destructive" },
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" });

async function DomainPanel({ params }: { params: PageProps<"/dashboard/sites/[siteId]/domain">["params"] }) {
  const { siteId } = await params;
  await requireSiteAccess(siteId, ["OWNER"]);
  const view = await domainView(siteId);
  const freeAddress = platformOrigins(env().PLATFORM_DOMAIN).site(view.slug).replace(/^https?:\/\//, "");
  const label = STATUS_LABEL[view.status];

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Your site is always available at <strong className="text-foreground">{freeAddress}</strong>. Once your own domain is verified, visitors to {freeAddress} are sent there
        automatically.
      </p>

      {!view.allowed && !view.domain ? (
        <Alert variant="warning">
          <AlertDescription className="text-foreground">Custom domains are part of the Pro plan. Upgrade from the LMS to connect your own domain.</AlertDescription>
        </Alert>
      ) : null}

      {view.allowed && !view.domain ? (
        <Card>
          <CardHeader>
            <CardTitle>Connect a domain</CardTitle>
            <CardDescription>Buy the domain first (for .lk domains, from a registrar such as LK Domain Registry), then enter it here.</CardDescription>
          </CardHeader>
          <CardContent>
            <ActionForm action={connectDomainAction} siteId={siteId} submitLabel="Connect domain" pendingLabel="Connecting…">
              <label htmlFor="domain" className="sr-only">
                Domain
              </label>
              <Input id="domain" name="domain" required inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="kavindumaths.lk" className="min-w-64 flex-1" />
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}

      {view.domain ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-3">
              <CardTitle className="text-lg">{view.domain}</CardTitle>
              <Badge variant={label.variant}>{label.text}</Badge>
            </div>
            <CardDescription>
              {view.checkedAt ? `Last checked ${dateFormat.format(view.checkedAt)}.` : null}
              {view.verifiedAt ? ` Live since ${dateFormat.format(view.verifiedAt)}.` : null}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {view.problem ? <p className="text-sm text-destructive">{view.problem}</p> : null}
            {view.status !== "VERIFIED" ? (
              <div className="space-y-3">
                <p className="text-sm">
                  Sign in where you bought the domain, open its <strong>DNS settings</strong> and add these records. Leave your other records (email, for
                  example) as they are. Changes usually show up within an hour, sometimes up to a day.
                </p>
                <RecordsTable view={view} />
              </div>
            ) : (
              <p className="text-sm">
                Visitors to <strong>{freeAddress}</strong> now go to{" "}
                <a className="underline underline-offset-4" href={`https://${view.domain}`}>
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
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function RecordsTable({ view }: { view: DomainView }) {
  if (view.records.length === 0) {
    return <p className="text-sm text-muted-foreground">No DNS records are needed on this server. Press “Check now”.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Name / Host</TableHead>
            <TableHead>Value</TableHead>
            <TableHead>Why</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {view.records.map((r) => (
            <TableRow key={`${r.type}:${r.host}:${r.value}`}>
              <TableCell className="font-mono">{r.type}</TableCell>
              <TableCell className="font-mono" title={r.host}>
                {r.name}
              </TableCell>
              <TableCell className="font-mono break-all">{r.value}</TableCell>
              <TableCell className="text-muted-foreground">{r.purpose === "routing" ? "Sends visitors to your site" : "Proves the domain is yours"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
