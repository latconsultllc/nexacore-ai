import Link from "next/link";
import { Suspense } from "react";
import {
  PhoneCall,
  UserPlus,
  CalendarCheck,
  Flame,
  ArrowRightLeft,
  Moon,
  MessageSquareText,
  Handshake,
} from "lucide-react";
import { KpiCard } from "@/components/admin/kpi-card";
import { DateRangeTabs } from "@/components/admin/date-range-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { resolveOrgId } from "@/lib/services/current-org";
import { getOverviewKpis } from "@/lib/services/analytics-service";
import { demoStore } from "@/lib/demo-data/store";
import { formatDateTime } from "@/lib/utils/format";

export default async function OverviewPage({
  searchParams,
}: PageProps<"/admin/overview">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const range = typeof params.range === "string" ? params.range : "7";
  const days = Number(range) || 7;
  const org = demoStore.getOrganization(orgId)!;
  const kpis = getOverviewKpis(orgId, days);
  const recentCalls = demoStore.callsFor(orgId).slice(0, 8);
  const orgSuffix = `?org=${orgId}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="text-sm text-muted">
            {org.name} · {org.city}, {org.region}
          </p>
        </div>
        <Suspense fallback={null}>
          <DateRangeTabs current={range} />
        </Suspense>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Calls Answered" value={kpis.callsAnswered} icon={PhoneCall} tone="accent" />
        <KpiCard label="New Leads" value={kpis.newLeads} icon={UserPlus} />
        <KpiCard label="Appointments Booked" value={kpis.appointmentsBooked} icon={CalendarCheck} />
        <KpiCard label="Hot Leads" value={kpis.hotLeads} icon={Flame} tone="hot" />
        <KpiCard label="Calls Transferred" value={kpis.callsTransferred} icon={ArrowRightLeft} />
        <KpiCard label="After-Hours Calls" value={kpis.afterHoursCalls} icon={Moon} />
        <KpiCard label="Web Conversations" value={kpis.webConversations} icon={MessageSquareText} />
        <KpiCard label="Walkthroughs Booked" value={kpis.walkthroughsBooked} icon={Handshake} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base font-semibold text-foreground">Recent Calls</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/admin/calls${orgSuffix}`}>View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentCalls.length === 0 ? (
            <EmptyCallsState orgSuffix={orgSuffix} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                    <th className="py-2 pr-4 font-medium">Time</th>
                    <th className="py-2 pr-4 font-medium">Caller</th>
                    <th className="py-2 pr-4 font-medium">Service</th>
                    <th className="py-2 pr-4 font-medium">Duration</th>
                    <th className="py-2 pr-4 font-medium">Disposition</th>
                    <th className="py-2 pr-4 font-medium">Urgency</th>
                    <th className="py-2 font-medium">Appointment</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCalls.map((call) => (
                    <tr
                      key={call.id}
                      className="border-b border-border-subtle/60 last:border-0 hover:bg-surface-raised/50"
                    >
                      <td className="py-3 pr-4 text-muted">{formatDateTime(call.startedAt, org.timezone)}</td>
                      <td className="py-3 pr-4">
                        <Link href={`/admin/calls/${call.id}${orgSuffix}`} className="font-medium hover:text-accent">
                          {call.callerName ?? call.fromNumber}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-muted">{call.analysis?.requestedService ?? "—"}</td>
                      <td className="py-3 pr-4 text-muted">{Math.round(call.durationSeconds / 60)}m</td>
                      <td className="py-3 pr-4">
                        <Badge variant="neutral">{call.disposition.replace(/_/g, " ")}</Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={call.urgencyLevel === "EMERGENCY" || call.urgencyLevel === "HIGH" ? "hot" : "neutral"}>
                          {call.urgencyLevel}
                        </Badge>
                      </td>
                      <td className="py-3">{call.appointmentBooked ? <Badge variant="success">Booked</Badge> : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyCallsState({ orgSuffix }: { orgSuffix: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <p className="text-sm text-muted">
        No calls yet. Connect a phone number or run a demo scenario to see NexaCore AI Receptionist in action.
      </p>
      <div className="flex gap-2">
        <Button asChild variant="secondary" size="sm">
          <Link href={`/admin/settings${orgSuffix}`}>Configure Phone</Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/demo">Run Demo Scenario</Link>
        </Button>
      </div>
    </div>
  );
}
