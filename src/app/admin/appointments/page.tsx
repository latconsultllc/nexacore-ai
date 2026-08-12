import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getOrgAppointments } from "@/lib/services/org-data-service";
import { formatDateTime } from "@/lib/utils/format";

const STATUS_VARIANT: Record<string, "success" | "warning" | "neutral" | "danger"> = {
  scheduled: "neutral",
  confirmed: "success",
  completed: "success",
  cancelled: "danger",
  no_show: "warning",
};

export default async function AppointmentsPage({ searchParams }: PageProps<"/admin/appointments">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const appointments = await getOrgAppointments(orgId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Appointments</h1>
        <p className="text-sm text-muted">{appointments.length} appointments for {org.name}</p>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Service</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Time</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Phone</th>
                  <th className="px-3 py-3 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => (
                  <tr key={appt.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-surface-raised/50">
                    <td className="px-5 py-3 font-medium">{appt.customerName}</td>
                    <td className="px-3 py-3 text-muted">{appt.serviceName}</td>
                    <td className="px-3 py-3 text-muted">{formatDateTime(appt.startAt, appt.timezone).split(",")[0]}</td>
                    <td className="px-3 py-3 text-muted">{formatDateTime(appt.startAt, appt.timezone).split(",")[1]}</td>
                    <td className="px-3 py-3"><Badge variant={STATUS_VARIANT[appt.status]}>{appt.status.replace(/_/g, " ")}</Badge></td>
                    <td className="px-3 py-3 text-muted">{appt.customerPhone}</td>
                    <td className="px-3 py-3 text-muted">{appt.source}</td>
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
