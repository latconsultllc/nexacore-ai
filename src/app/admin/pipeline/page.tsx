import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DataLabel } from "@/components/admin/data-label";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { PIPELINE_STAGES } from "@/lib/types/domain";
import { relativeTime, formatCurrency } from "@/lib/utils/format";
import { getNextBestAction } from "@/lib/services/next-best-action-service";

export default async function PipelinePage({ searchParams }: PageProps<"/admin/pipeline">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const leads = demoStore.leadsFor(orgId);
  const orgSuffix = `?org=${orgId}`;

  const totalValue = leads
    .filter((l) => l.pipelineStage !== "WON" && l.pipelineStage !== "LOST")
    .reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Pipeline</h1>
          <p className="text-sm text-muted">{org.name} · {leads.length} leads across the acquisition funnel</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted">Open pipeline value</span>
          <span className="font-semibold text-foreground">{formatCurrency(totalValue, org.currency)}</span>
          <DataLabel kind="estimated" />
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {PIPELINE_STAGES.map((stage) => {
          const stageLeads = leads.filter((l) => l.pipelineStage === stage.value);
          const stageValue = stageLeads.reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0);
          return (
            <div key={stage.value} className="flex w-72 shrink-0 flex-col gap-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">{stage.label}</span>
                <span className="text-xs text-muted">{stageLeads.length}</span>
              </div>
              {stageValue > 0 && (
                <div className="px-1 text-xs text-muted">{formatCurrency(stageValue, org.currency)}</div>
              )}
              <div className="flex flex-col gap-2">
                {stageLeads.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border-subtle px-3 py-6 text-center text-xs text-muted">
                    No leads
                  </div>
                ) : (
                  stageLeads.map((lead) => {
                    const nextAction = getNextBestAction(lead);
                    return (
                      <Link key={lead.id} href={`/admin/leads/${lead.id}${orgSuffix}`}>
                        <Card className="transition-colors hover:border-accent/50">
                          <CardContent className="flex flex-col gap-2 p-4">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-foreground">
                                {[lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead"}
                              </span>
                              <Badge variant={lead.temperature === "HOT" ? "hot" : lead.temperature === "WARM" ? "warning" : "neutral"}>
                                {lead.qualificationScore}
                              </Badge>
                            </div>
                            <div className="text-xs text-muted">{lead.primaryProblem ?? lead.industry ?? "—"}</div>
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted">{lead.acquisitionSource.replace(/_/g, " ")}</span>
                              {lead.estimatedValue !== undefined && (
                                <span className="font-medium text-foreground">{formatCurrency(lead.estimatedValue, org.currency)}</span>
                              )}
                            </div>
                            <div className="border-t border-border-subtle/60 pt-2 text-xs text-muted">
                              Next: {nextAction.action}
                            </div>
                            <div className="text-[11px] text-muted/70">{relativeTime(lead.updatedAt)}</div>
                          </CardContent>
                        </Card>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
