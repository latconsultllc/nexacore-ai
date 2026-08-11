import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ReactivationCampaignForm } from "@/components/admin/reactivation-campaign-form";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";

const SEGMENT_FILTER: Record<string, (l: ReturnType<typeof demoStore.leadsFor>[number]) => boolean> = {
  unbooked: (l) => ["NEW", "CONTACTED"].includes(l.pipelineStage),
  "lost-estimates": (l) => l.pipelineStage === "FOLLOW_UP",
  "past-customers": (l) => l.pipelineStage === "WON",
  "reactivation-flagged": (l) => l.pipelineStage === "REACTIVATION",
};

export default async function ReactivationPage({ searchParams }: PageProps<"/admin/reactivation">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const segment = typeof params.segment === "string" ? params.segment : undefined;

  const allLeads = demoStore.leadsFor(orgId);
  const audience = (segment && SEGMENT_FILTER[segment] ? allLeads.filter(SEGMENT_FILTER[segment]) : allLeads.slice(0, 10)).map(
    (l) => ({ id: l.id, name: [l.firstName, l.lastName].filter(Boolean).join(" ") || "Unnamed lead" })
  );

  const campaigns = demoStore.reactivationCampaignsFor(orgId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reactivation Campaigns</h1>
        <p className="text-sm text-muted">{org.name} · Audience → Offer → Message → Channel → Launch</p>
      </div>

      <ReactivationCampaignForm organizationId={orgId} audience={audience} />

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Campaigns</h2>
        {campaigns.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted">No reactivation campaigns yet.</CardContent>
          </Card>
        ) : (
          campaigns.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-medium text-foreground">{c.name}</div>
                  <div className="text-xs text-muted">{c.offer} · {c.channels.join(", ")}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="neutral">{c.createdBy === "ai_drafted_pending_approval" ? "AI-drafted" : "Staff-created"}</Badge>
                  <Badge variant={c.status === "active" ? "success" : c.status === "draft" ? "warning" : "neutral"}>{c.status}</Badge>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
