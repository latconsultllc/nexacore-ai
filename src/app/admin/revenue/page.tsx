import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataLabel } from "@/components/admin/data-label";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { formatCurrency, relativeTime } from "@/lib/utils/format";

export default async function RevenuePage({ searchParams }: PageProps<"/admin/revenue">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const orgSuffix = `?org=${orgId}`;

  const leads = demoStore.leadsFor(orgId);
  const openLeads = leads.filter((l) => l.pipelineStage !== "WON" && l.pipelineStage !== "LOST");
  const wonLeads = leads.filter((l) => l.pipelineStage === "WON");

  const estimatedPipeline = openLeads.reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0);
  const wonRevenue = wonLeads.reduce((sum, l) => sum + (l.actualRevenue ?? 0), 0);
  const wonWithoutActual = wonLeads.filter((l) => l.actualRevenue === undefined).length;

  const revenueEvents = demoStore.revenueEventsFor(orgId).slice(0, 15);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Revenue</h1>
        <p className="text-sm text-muted">{org.name} · Estimated Pipeline vs. Won Revenue — never blurred together</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">Estimated Pipeline</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="text-3xl font-semibold text-foreground">{formatCurrency(estimatedPipeline, org.currency)}</div>
              <DataLabel kind="estimated" />
            </div>
            <p className="text-xs text-muted">{openLeads.length} open leads, demo-computed from per-service opportunity values.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold text-foreground">Won Revenue</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="text-3xl font-semibold text-foreground">{formatCurrency(wonRevenue, org.currency)}</div>
              <DataLabel kind="actual" />
            </div>
            <p className="text-xs text-muted">
              {wonLeads.length} won leads.{" "}
              {wonWithoutActual > 0 && `${wonWithoutActual} still need actual revenue entered manually.`}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">Revenue Events</CardTitle></CardHeader>
        <CardContent className="p-0">
          {revenueEvents.length === 0 ? (
            <p className="p-5 text-sm text-muted">No revenue events recorded yet — these appear when a job is completed with actual revenue entered.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-2 font-medium">Time</th>
                    <th className="px-3 py-2 font-medium">Type</th>
                    <th className="px-3 py-2 font-medium">Lead</th>
                    <th className="px-3 py-2 font-medium">Amount</th>
                    <th className="px-3 py-2 font-medium">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {revenueEvents.map((event) => {
                    const lead = event.leadId ? demoStore.getLead(event.leadId) : undefined;
                    return (
                      <tr key={event.id} className="border-b border-border-subtle/60 last:border-0">
                        <td className="px-5 py-2 text-muted">{relativeTime(event.occurredAt)}</td>
                        <td className="px-3 py-2 text-foreground">{event.type}</td>
                        <td className="px-3 py-2">
                          {lead ? (
                            <Link href={`/admin/leads/${lead.id}${orgSuffix}`} className="hover:text-accent">
                              {[lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead"}
                            </Link>
                          ) : "—"}
                        </td>
                        <td className="px-3 py-2 font-medium text-foreground">{formatCurrency(event.amount, org.currency)}</td>
                        <td className="px-3 py-2 text-muted">{event.note ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
