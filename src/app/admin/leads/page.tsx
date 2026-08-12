import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { DataLabel } from "@/components/admin/data-label";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getOrgLeads } from "@/lib/services/org-data-service";
import { relativeTime, formatCurrency } from "@/lib/utils/format";
import { STAGE_VARIANT, stageLabel } from "@/lib/utils/pipeline-stage-ui";

const TEMP_VARIANT: Record<string, "hot" | "warning" | "neutral"> = {
  HOT: "hot",
  WARM: "warning",
  COLD: "neutral",
  UNKNOWN: "neutral",
};

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const stageFilter = typeof params.stage === "string" ? params.stage : undefined;
  const allLeads = await getOrgLeads(orgId);
  const leads = stageFilter ? allLeads.filter((l) => l.pipelineStage === stageFilter) : allLeads;
  const orgSuffix = `?org=${orgId}`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
        <p className="text-sm text-muted">
          {leads.length} leads for {org.name}
          {stageFilter && <> · filtered to {stageFilter.replace(/_/g, " ")}</>}
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-3 py-3 font-medium">Company</th>
                  <th className="px-3 py-3 font-medium">Acquisition Source</th>
                  <th className="px-3 py-3 font-medium">Temperature</th>
                  <th className="px-3 py-3 font-medium">Score</th>
                  <th className="px-3 py-3 font-medium">Stage</th>
                  <th className="px-3 py-3 font-medium">Est. Value</th>
                  <th className="px-3 py-3 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-surface-raised/50">
                    <td className="px-5 py-3">
                      <Link href={`/admin/leads/${lead.id}${orgSuffix}`} className="font-medium hover:text-accent">
                        {[lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead"}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-muted">{lead.businessName ?? "—"}</td>
                    <td className="px-3 py-3 text-muted">{lead.acquisitionSource.replace(/_/g, " ")}</td>
                    <td className="px-3 py-3"><Badge variant={TEMP_VARIANT[lead.temperature]}>{lead.temperature}</Badge></td>
                    <td className="px-3 py-3 text-muted">{lead.qualificationScore}</td>
                    <td className="px-3 py-3"><Badge variant={STAGE_VARIANT[lead.pipelineStage]}>{stageLabel(lead.pipelineStage)}</Badge></td>
                    <td className="px-3 py-3">
                      {lead.estimatedValue !== undefined ? (
                        <span className="flex items-center gap-1.5 text-muted">
                          {formatCurrency(lead.estimatedValue, org.currency)}
                          <DataLabel kind="estimated" />
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-muted">{relativeTime(lead.updatedAt)}</td>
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
