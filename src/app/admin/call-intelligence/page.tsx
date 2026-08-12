import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getSpeedToLeadMetrics } from "@/lib/services/analytics-service";
import { getOrgCalls } from "@/lib/services/org-data-service";
import { relativeTime } from "@/lib/utils/format";

// Speed-to-Lead is the flagship metric here — lead received -> first AI
// response, averaged from real Lead timestamps (see
// getSpeedToLeadMetrics). Call analysis reuses the existing rich
// Call.analysis data already captured by voice calls.
export default async function CallIntelligencePage({ searchParams }: PageProps<"/admin/call-intelligence">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const orgSuffix = `?org=${orgId}`;
  const speedToLead = getSpeedToLeadMetrics(orgId);
  const recentCalls = (await getOrgCalls(orgId)).filter((c) => c.analysis).slice(0, 10);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Call Intelligence</h1>
        <p className="text-sm text-muted">{org.name} · speed-to-lead and AI call analysis</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted">Average AI Response Time</div>
            <div className="mt-1 text-2xl font-semibold text-foreground">
              {speedToLead.averageAiResponseSeconds !== undefined ? `${speedToLead.averageAiResponseSeconds}s` : "—"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted">Avg. Time to Appointment</div>
            <div className="mt-1 text-2xl font-semibold text-foreground">
              {speedToLead.averageAppointmentBookingHours !== undefined ? `${speedToLead.averageAppointmentBookingHours}h` : "—"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted">Sample Size</div>
            <div className="mt-1 text-2xl font-semibold text-foreground">{speedToLead.sampleSize} leads</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="border-b border-border-subtle px-5 py-3 text-sm font-semibold text-foreground">Recent Call Analysis</div>
          {recentCalls.length === 0 ? (
            <p className="p-5 text-sm text-muted">No analyzed calls yet.</p>
          ) : (
            <div className="flex flex-col divide-y divide-border-subtle/60">
              {recentCalls.map((call) => (
                <Link key={call.id} href={`/admin/calls/${call.id}${orgSuffix}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-surface-raised/50">
                  <div>
                    <div className="text-sm font-medium text-foreground">{call.callerName ?? call.fromNumber}</div>
                    <div className="text-xs text-muted">{call.analysis?.callerIntent}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={call.analysis?.sentiment === "positive" ? "success" : call.analysis?.sentiment === "negative" ? "danger" : "neutral"}>
                      {call.analysis?.sentiment}
                    </Badge>
                    <span className="text-xs text-muted">{relativeTime(call.startedAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
