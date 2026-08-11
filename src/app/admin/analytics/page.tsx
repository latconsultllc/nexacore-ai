import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateRangeTabs } from "@/components/admin/date-range-tabs";
import { CallsByDayChart, BreakdownChart } from "@/components/admin/charts";
import { resolveOrgId } from "@/lib/services/current-org";
import {
  getOverviewKpis,
  getCallsByDay,
  getDispositionBreakdown,
  getLeadsBySource,
  getRoiSnapshot,
} from "@/lib/services/analytics-service";
import { demoStore } from "@/lib/demo-data/store";
import { formatCurrency } from "@/lib/utils/format";

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const range = typeof params.range === "string" ? params.range : "30";
  const days = Number(range) || 30;
  const org = demoStore.getOrganization(orgId)!;

  const kpis = getOverviewKpis(orgId, days);
  const callsByDay = getCallsByDay(orgId, days);
  const dispositions = getDispositionBreakdown(orgId, days);
  const leadsBySource = getLeadsBySource(orgId, days);
  const roi = getRoiSnapshot(orgId, days);

  const bookingRate = kpis.callsAnswered
    ? Math.round((kpis.appointmentsBooked / kpis.callsAnswered) * 100)
    : 0;
  const transferRate = kpis.callsAnswered
    ? Math.round((kpis.callsTransferred / kpis.callsAnswered) * 100)
    : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted">Know exactly what your AI receptionist is doing.</p>
        </div>
        <Suspense fallback={null}>
          <DateRangeTabs current={range} />
        </Suspense>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <MiniStat label="Total Calls" value={kpis.callsAnswered} />
        <MiniStat label="Booking Rate" value={`${bookingRate}%`} />
        <MiniStat label="Transfer Rate" value={`${transferRate}%`} />
        <MiniStat label="Hot Leads" value={kpis.hotLeads} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">Calls by Day</CardTitle></CardHeader>
          <CardContent><CallsByDayChart data={callsByDay} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">Calls by Disposition</CardTitle></CardHeader>
          <CardContent>
            <BreakdownChart data={dispositions} dataKey="count" nameKey="disposition" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">Leads by Source</CardTitle></CardHeader>
          <CardContent>
            <BreakdownChart data={leadsBySource} dataKey="count" nameKey="source" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">ROI Snapshot</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <RoiRow label="Appointments Captured" value={roi.appointmentsCaptured.toString()} />
            <RoiRow label="After-Hours Opportunities" value={roi.afterHoursOpportunities.toString()} />
            <RoiRow
              label="Estimated Pipeline Value"
              value={formatCurrency(roi.estimatedPipelineValue, roi.currency as "USD" | "CAD")}
            />
            <p className="pt-1 text-xs text-muted">
              Illustrative estimate based on {org.name}&apos;s average job value and estimated close rate. Actual results vary.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
        <div className="mt-1 text-xl font-semibold text-foreground">{value}</div>
      </CardContent>
    </Card>
  );
}

function RoiRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border-subtle/60 pb-2 last:border-0">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}
