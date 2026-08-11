import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DataLabel } from "@/components/admin/data-label";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { formatCurrency, relativeTime } from "@/lib/utils/format";
import { STAGE_VARIANT, stageLabel } from "@/lib/utils/pipeline-stage-ui";

export default async function OpportunitiesPage({ searchParams }: PageProps<"/admin/opportunities">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const orgSuffix = `?org=${orgId}`;

  const opportunities = demoStore
    .leadsFor(orgId)
    .filter((l) => l.pipelineStage !== "LOST")
    .sort((a, b) => (b.estimatedValue ?? 0) - (a.estimatedValue ?? 0));

  const totalEstimated = opportunities
    .filter((l) => l.pipelineStage !== "WON")
    .reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0);
  const totalWon = opportunities
    .filter((l) => l.pipelineStage === "WON")
    .reduce((sum, l) => sum + (l.actualRevenue ?? l.estimatedValue ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Opportunities</h1>
        <p className="text-sm text-muted">{org.name} · every lead sorted by opportunity value</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-2 p-5">
            <div>
              <div className="text-xs uppercase tracking-wide text-muted">Open Estimated Value</div>
              <div className="text-2xl font-semibold text-foreground">{formatCurrency(totalEstimated, org.currency)}</div>
            </div>
            <DataLabel kind="estimated" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-2 p-5">
            <div>
              <div className="text-xs uppercase tracking-wide text-muted">Won Value</div>
              <div className="text-2xl font-semibold text-foreground">{formatCurrency(totalWon, org.currency)}</div>
            </div>
            <DataLabel kind="actual" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Lead</th>
                  <th className="px-3 py-3 font-medium">Source</th>
                  <th className="px-3 py-3 font-medium">Stage</th>
                  <th className="px-3 py-3 font-medium">Value</th>
                  <th className="px-3 py-3 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {opportunities.map((lead) => {
                  const isWon = lead.pipelineStage === "WON";
                  const value = isWon ? lead.actualRevenue ?? lead.estimatedValue : lead.estimatedValue;
                  return (
                    <tr key={lead.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-surface-raised/50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/leads/${lead.id}${orgSuffix}`} className="font-medium hover:text-accent">
                          {[lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead"}
                        </Link>
                        {lead.businessName && <div className="text-xs text-muted">{lead.businessName}</div>}
                      </td>
                      <td className="px-3 py-3 text-muted">{lead.acquisitionSource.replace(/_/g, " ")}</td>
                      <td className="px-3 py-3"><Badge variant={STAGE_VARIANT[lead.pipelineStage]}>{stageLabel(lead.pipelineStage)}</Badge></td>
                      <td className="px-3 py-3">
                        {value !== undefined ? (
                          <span className="flex items-center gap-1.5 font-medium text-foreground">
                            {formatCurrency(value, org.currency)}
                            <DataLabel kind={isWon && lead.actualRevenue !== undefined ? "actual" : "estimated"} />
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-3 text-muted">{relativeTime(lead.updatedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
