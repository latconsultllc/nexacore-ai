import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { relativeTime } from "@/lib/utils/format";

// Audience-selection entry point for reactivation — old/lost/follow-up
// leads that have gone quiet. Selecting a segment hands off to
// /admin/reactivation with a prefilled audience.
export default async function DatabaseReactivationPage({ searchParams }: PageProps<"/admin/database-reactivation">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const orgSuffix = `?org=${orgId}`;
  const leads = demoStore.leadsFor(orgId);

  const staleDays = 3;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - staleDays);
  const cutoffIso = cutoff.toISOString();

  const segments = [
    {
      key: "unbooked",
      label: "Unbooked leads",
      description: `New/Contacted leads with no movement in ${staleDays}+ days`,
      leads: leads.filter((l) => ["NEW", "CONTACTED"].includes(l.pipelineStage) && l.updatedAt < cutoffIso),
    },
    {
      key: "lost-estimates",
      label: "Lost estimates",
      description: "Leads whose estimate was never followed up",
      leads: leads.filter((l) => l.pipelineStage === "FOLLOW_UP" && demoStore.estimatesForLead(l.id).length > 0),
    },
    {
      key: "past-customers",
      label: "Past customers",
      description: "Leads that already won a job — candidates for seasonal re-engagement",
      leads: leads.filter((l) => l.pipelineStage === "WON"),
    },
    {
      key: "reactivation-flagged",
      label: "Already flagged for reactivation",
      description: "Leads currently in the Reactivation stage",
      leads: leads.filter((l) => l.pipelineStage === "REACTIVATION"),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Database Reactivation</h1>
        <p className="text-sm text-muted">{org.name} · select an audience segment to build a reactivation campaign</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {segments.map((segment) => (
          <Card key={segment.key}>
            <CardContent className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium text-foreground">{segment.label}</div>
                  <div className="text-xs text-muted">{segment.description}</div>
                </div>
                <Badge variant="neutral">{segment.leads.length}</Badge>
              </div>
              {segment.leads.length > 0 && (
                <ul className="flex flex-col gap-1 text-xs text-muted">
                  {segment.leads.slice(0, 4).map((l) => (
                    <li key={l.id}>
                      {[l.firstName, l.lastName].filter(Boolean).join(" ") || "Unnamed lead"} · {relativeTime(l.updatedAt)}
                    </li>
                  ))}
                  {segment.leads.length > 4 && <li>+{segment.leads.length - 4} more</li>}
                </ul>
              )}
              <Link
                href={`/admin/reactivation${orgSuffix}&segment=${segment.key}`}
                className="text-sm text-accent hover:underline"
              >
                Build reactivation campaign →
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
