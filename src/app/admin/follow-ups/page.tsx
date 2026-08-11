import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EstimateActions } from "@/components/admin/estimate-actions";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { formatCurrency, relativeTime } from "@/lib/utils/format";

// Estimate Follow-Up queue — estimates in "sent" status past their
// next_follow_up_at, per the day 1/3/7/14 cadence in seed-growth.ts /
// automation-engine.ts's estimate_follow_up workflow. Business can disable
// or manually trigger the cadence per estimate here.
export default async function FollowUpsPage({ searchParams }: PageProps<"/admin/follow-ups">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const orgSuffix = `?org=${orgId}`;
  const now = new Date().toISOString();

  const estimates = demoStore
    .estimatesFor(orgId)
    .filter((e) => e.status === "sent")
    .sort((a, b) => (a.nextFollowUpAt ?? "").localeCompare(b.nextFollowUpAt ?? ""));

  const due = estimates.filter((e) => e.nextFollowUpAt && e.nextFollowUpAt <= now);
  const upcoming = estimates.filter((e) => !e.nextFollowUpAt || e.nextFollowUpAt > now);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Follow-Ups</h1>
        <p className="text-sm text-muted">{org.name} · estimates awaiting a response, on a day 1/3/7/14 cadence</p>
      </div>

      <Section title={`Due Now (${due.length})`} estimates={due} orgSuffix={orgSuffix} org={org} nowIso={now} />
      {upcoming.length > 0 && (
        <Section title={`Scheduled (${upcoming.length})`} estimates={upcoming} orgSuffix={orgSuffix} org={org} nowIso={now} />
      )}
    </div>
  );
}

function Section({
  title,
  estimates,
  orgSuffix,
  org,
  nowIso,
}: {
  title: string;
  estimates: ReturnType<typeof demoStore.estimatesFor>;
  orgSuffix: string;
  org: NonNullable<ReturnType<typeof demoStore.getOrganization>>;
  nowIso: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {estimates.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted">Nothing here.</CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {estimates.map((estimate) => {
            const lead = demoStore.getLead(estimate.leadId);
            const daysSinceSent = Math.floor((new Date(nowIso).getTime() - new Date(estimate.sentAt).getTime()) / 86_400_000);
            return (
              <Card key={estimate.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <Link href={`/admin/leads/${estimate.leadId}${orgSuffix}`} className="font-medium text-foreground hover:text-accent">
                      {lead ? [lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead" : "Unknown lead"}
                    </Link>
                    <div className="text-xs text-muted">
                      {estimate.serviceName} · {formatCurrency(estimate.estimatedValue, org.currency)} · sent {daysSinceSent}d ago
                    </div>
                    {estimate.lastFollowUpAt && (
                      <div className="text-xs text-muted">Last follow-up {relativeTime(estimate.lastFollowUpAt)}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="warning">Estimate Sent</Badge>
                    <EstimateActions estimateId={estimate.id} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
