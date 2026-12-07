import { Suspense } from "react";
import type { Metadata } from "next";
import { pageContext } from "@/lib/dashboard/queries";
import { describeAction, describeActor } from "@/lib/dashboard/activity";
import { userNames } from "@/lib/db/platform";
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata: Metadata = { title: "Activity" };

const LIMIT = 200;
const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" });

/** The audit log of one site, newest first. Owners only: it shows who changed what. */
export default function ActivityPage({ params }: PageProps<"/dashboard/sites/[siteId]/activity">) {
  return (
    <>
      <PageHeader title="Activity" description={`Every change to this site, who made it and when (Sri Lanka time). The latest ${LIMIT} are shown.`} />
      <Suspense fallback={<PageSkeleton />}>
        <Log params={params} />
      </Suspense>
    </>
  );
}

async function Log({ params }: { params: PageProps<"/dashboard/sites/[siteId]/activity">["params"] }) {
  const { siteId } = await params;
  const ctx = await pageContext(siteId, ["OWNER"]);
  const entries = await ctx.db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: LIMIT,
    select: { id: true, action: true, actorId: true, impersonatorId: true, createdAt: true },
  });
  const names = await userNames(entries.flatMap((e) => [e.actorId, e.impersonatorId]).filter((id): id is string => Boolean(id)));
  if (!entries.length) {
    return (
      <Card>
        <CardContent className="text-sm text-muted-foreground">Nothing yet.</CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>What</TableHead>
              <TableHead>Who</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">{time.format(e.createdAt)}</TableCell>
                <TableCell>{describeAction(e.action)}</TableCell>
                <TableCell>
                  {describeActor({
                    action: e.action,
                    actorName: e.actorId ? (names.get(e.actorId) ?? null) : null,
                    impersonatorName: e.impersonatorId ? (names.get(e.impersonatorId) ?? null) : null,
                  })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
