import { Suspense } from "react";
import Link from "next/link";
import {
  UserPlus,
  BadgeCheck,
  CalendarCheck,
  Trophy,
  RefreshCcw,
} from "lucide-react";
import { KpiCard } from "@/components/admin/kpi-card";
import { DateRangeTabs } from "@/components/admin/date-range-tabs";
import { DataLabel } from "@/components/admin/data-label";
import { GrowthBriefCard } from "@/components/admin/growth-brief-card";
import { RevenueActionsQueue } from "@/components/admin/revenue-actions-queue";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getOrgLeads, getOrgAppointments } from "@/lib/services/org-data-service";
import { getBrandForOrg } from "@/lib/config/white-label";
import { formatCurrency, relativeTime } from "@/lib/utils/format";
import { getTodayActivity, getTodaysGrowthBrief } from "@/lib/services/growth-brief-service";
import { getRevenueActions } from "@/lib/services/revenue-actions-service";

// The Growth Command Center — the new default admin landing page, replacing
// the old redirect to /admin/overview. Answers "is NexaCore making this
// business money?" first, with calls/leads-as-activity as supporting detail
// rather than the headline (see docs/architecture.md).
export default async function CommandCenterPage({ searchParams }: PageProps<"/admin">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const range = typeof params.range === "string" ? params.range : "7";
  const days = Number(range) || 7;
  const org = demoStore.getOrganization(orgId)!;
  const brand = getBrandForOrg(orgId);

  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceIso = since.toISOString();

  const leads = await getOrgLeads(orgId);
  const leadsInRange = leads.filter((l) => l.createdAt >= sinceIso);
  const openPipelineLeads = leads.filter(
    (l) => l.pipelineStage !== "WON" && l.pipelineStage !== "LOST"
  );
  const qualifiedOrFurther = leadsInRange.filter((l) =>
    ["QUALIFIED", "APPOINTMENT_BOOKED", "ESTIMATE_SCHEDULED", "ESTIMATE_SENT", "WON"].includes(
      l.pipelineStage
    )
  );
  const appointments = (await getOrgAppointments(orgId)).filter((a) => a.createdAt >= sinceIso);
  const jobs = demoStore.jobsFor(orgId);
  const jobsWonInRange = jobs.filter(
    (j) => j.status === "completed" && j.completedAt && j.completedAt >= sinceIso
  );
  const revenueEvents = demoStore.revenueEventsFor(orgId).filter((e) => e.occurredAt >= sinceIso);
  const lostLeadsRecovered = revenueEvents.filter((e) => e.type === "reactivated").length;

  const estimatedPipelineValue = openPipelineLeads.reduce(
    (sum, l) => sum + (l.estimatedValue ?? 0),
    0
  );
  const wonRevenue = jobsWonInRange.reduce((sum, j) => sum + (j.actualRevenue ?? 0), 0);

  const campaigns = demoStore.campaignsFor(orgId);
  const totalSpend = campaigns.reduce(
    (sum, c) => sum + demoStore.campaignSpendFor(c.id).reduce((s, sp) => s + sp.amount, 0),
    0
  );
  const campaignAttributedLeads = leadsInRange.filter((l) => l.attribution?.campaignId).length;
  const costPerLead = campaignAttributedLeads > 0 ? totalSpend / campaignAttributedLeads : undefined;
  const roas = totalSpend > 0 ? wonRevenue / totalSpend : undefined;

  const todayActivity = getTodayActivity(orgId);
  const growthBrief = await getTodaysGrowthBrief(orgId);
  const revenueActions = getRevenueActions(orgId);
  const orgSuffix = `?org=${orgId}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Growth Command Center</h1>
          <p className="text-sm text-muted">{org.name} · Is {brand.name} making this business money?</p>
        </div>
        <Suspense fallback={null}>
          <DateRangeTabs current={range} />
        </Suspense>
      </div>

      <Card className="border-accent/30 bg-accent-soft/40">
        <CardContent className="flex flex-col gap-2 p-6">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wide text-muted">Pipeline Created</span>
            <DataLabel kind="estimated" />
          </div>
          <div className="text-4xl font-semibold tracking-tight text-foreground">
            {formatCurrency(estimatedPipelineValue, org.currency)}
          </div>
          <p className="text-xs text-muted">
            Sum of estimated value across every open lead — not booked revenue. See{" "}
            <Link href={`/admin/revenue?org=${orgId}`} className="underline hover:text-accent">
              Won Revenue
            </Link>{" "}
            for what&apos;s actually closed.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <KpiCard label="New Leads" value={leadsInRange.length} icon={UserPlus} tone="accent" />
        <KpiCard label="Qualified" value={qualifiedOrFurther.length} icon={BadgeCheck} />
        <KpiCard label="Appointments Booked" value={appointments.length} icon={CalendarCheck} />
        <KpiCard label="Jobs Won" value={jobsWonInRange.length} icon={Trophy} tone="hot" />
        <KpiCard label="Lost Leads Recovered" value={lostLeadsRecovered} icon={RefreshCcw} />
      </div>

      <GrowthBriefCard brief={growthBrief} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">Won Revenue</CardTitle></CardHeader>
          <CardContent className="flex items-center gap-2">
            <div className="text-2xl font-semibold text-foreground">{formatCurrency(wonRevenue, org.currency)}</div>
            <DataLabel kind="actual" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">Cost Per Lead</CardTitle></CardHeader>
          <CardContent className="flex items-center gap-2">
            <div className="text-2xl font-semibold text-foreground">
              {costPerLead !== undefined ? formatCurrency(costPerLead, org.currency) : "—"}
            </div>
            <DataLabel kind="demo" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">Return on Ad Spend</CardTitle></CardHeader>
          <CardContent className="flex items-center gap-2">
            <div className="text-2xl font-semibold text-foreground">
              {roas !== undefined ? `${roas.toFixed(1)}x` : "—"}
            </div>
            <DataLabel kind="demo" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RevenueActionsQueue actions={revenueActions} currency={org.currency} orgSuffix={orgSuffix} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground">What {brand.name} Did Today</CardTitle>
          </CardHeader>
          <CardContent>
            {todayActivity.length === 0 ? (
              <p className="text-sm text-muted">
                No activity yet today. Try the{" "}
                <Link href="/demo" className="underline hover:text-accent">
                  acquisition demo
                </Link>{" "}
                to see this feed come alive.
              </p>
            ) : (
              <ol className="flex flex-col gap-4">
                {todayActivity.map((item, i) => (
                  <li key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="text-xs text-muted">{relativeTime(item.occurredAt)}</span>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-foreground">{item.label}</div>
                      {item.detail && <div className="text-xs text-muted">{item.detail}</div>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
