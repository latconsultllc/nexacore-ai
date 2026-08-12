import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getOrgCalls } from "@/lib/services/org-data-service";
import { formatDateTime } from "@/lib/utils/format";

export default async function CallsPage({ searchParams }: PageProps<"/admin/calls">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const calls = await getOrgCalls(orgId);
  const orgSuffix = `?org=${orgId}`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Calls</h1>
        <p className="text-sm text-muted">{calls.length} calls for {org.name}</p>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Time</th>
                  <th className="px-3 py-3 font-medium">Caller</th>
                  <th className="px-3 py-3 font-medium">Service</th>
                  <th className="px-3 py-3 font-medium">Duration</th>
                  <th className="px-3 py-3 font-medium">Disposition</th>
                  <th className="px-3 py-3 font-medium">Urgency</th>
                  <th className="px-3 py-3 font-medium">After Hours</th>
                  <th className="px-3 py-3 font-medium">Appointment</th>
                </tr>
              </thead>
              <tbody>
                {calls.map((call) => (
                  <tr key={call.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-surface-raised/50">
                    <td className="px-5 py-3 text-muted">{formatDateTime(call.startedAt, org.timezone)}</td>
                    <td className="px-3 py-3">
                      <Link href={`/admin/calls/${call.id}${orgSuffix}`} className="font-medium hover:text-accent">
                        {call.callerName ?? call.fromNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-muted">{call.analysis?.requestedService ?? "—"}</td>
                    <td className="px-3 py-3 text-muted">{Math.round(call.durationSeconds / 60)}m</td>
                    <td className="px-3 py-3"><Badge variant="neutral">{call.disposition.replace(/_/g, " ")}</Badge></td>
                    <td className="px-3 py-3">
                      <Badge variant={call.urgencyLevel === "EMERGENCY" || call.urgencyLevel === "HIGH" ? "hot" : "neutral"}>
                        {call.urgencyLevel}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-muted">{call.afterHours ? "Yes" : "No"}</td>
                    <td className="px-3 py-3">{call.appointmentBooked ? <Badge variant="success">Booked</Badge> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
