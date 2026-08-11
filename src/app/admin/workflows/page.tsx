import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { WorkflowToggle } from "@/components/admin/workflow-toggle";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";

const TRIGGER_LABEL: Record<string, string> = {
  "lead.created": "New lead created",
  "call.missed": "Call missed",
  "call.completed": "Call completed",
  "appointment.booked": "Appointment booked",
  "appointment.completed": "Appointment completed",
  "estimate.created": "Estimate created",
  "estimate.unanswered": "Estimate unanswered",
  "job.completed": "Job completed",
  "lead.inactive": "Lead inactive",
  "review.requested": "Review requested",
};

const ACTION_LABEL: Record<string, string> = {
  send_sms: "Send SMS",
  send_email: "Send email",
  create_task: "Create task",
  schedule_followup: "Schedule follow-up",
  update_stage: "Update stage",
  notify_team: "Notify team",
  request_review: "Request review",
  start_reactivation: "Start reactivation",
  call_lead: "Call lead",
};

// Curated automation engine, not a workflow builder — this page is a
// read-only view of the seeded config plus an enable/disable toggle. See
// automation-engine.ts's header comment for why.
export default async function WorkflowsPage({ searchParams }: PageProps<"/admin/workflows">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const workflows = demoStore.automationWorkflowsFor(orgId);
  const recentRuns = demoStore.automationRunsFor(orgId).slice(0, 20);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Workflows</h1>
        <p className="text-sm text-muted">{org.name} · curated acquisition automations, each guarded against runaway sends</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {workflows.map((workflow) => (
          <Card key={workflow.id}>
            <CardContent className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium text-foreground">{workflow.name}</div>
                  <div className="text-xs text-muted">Trigger: {TRIGGER_LABEL[workflow.trigger] ?? workflow.trigger}</div>
                </div>
                <WorkflowToggle workflowId={workflow.id} enabled={workflow.enabled} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {workflow.actions.map((a) => (
                  <Badge key={a} variant="neutral">{ACTION_LABEL[a] ?? a}</Badge>
                ))}
              </div>
              <div className="flex gap-4 text-xs text-muted">
                <span>Cooldown: {workflow.cooldownMinutes > 0 ? `${workflow.cooldownMinutes}m` : "none"}</span>
                <span>Max runs: {workflow.maximumRuns ?? "unlimited"}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3">
            <span className="text-sm font-semibold text-foreground">Recent Runs (Audit Trail)</span>
          </div>
          {recentRuns.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted">No automation runs yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-2 font-medium">Time</th>
                    <th className="px-3 py-2 font-medium">Workflow</th>
                    <th className="px-3 py-2 font-medium">Trigger</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRuns.map((run) => {
                    const workflow = demoStore.getAutomationWorkflow(run.workflowId);
                    return (
                      <tr key={run.id} className="border-b border-border-subtle/60 last:border-0">
                        <td className="px-5 py-2 text-muted">{new Date(run.occurredAt).toLocaleString()}</td>
                        <td className="px-3 py-2 text-foreground">{workflow?.name ?? "—"}</td>
                        <td className="px-3 py-2 text-muted">{TRIGGER_LABEL[run.triggeredBy] ?? run.triggeredBy}</td>
                        <td className="px-3 py-2">
                          <Badge variant={run.status === "success" ? "success" : run.status === "failed" ? "danger" : "warning"}>
                            {run.status.replace(/_/g, " ")}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 text-muted">{run.actionsRun.map((a) => ACTION_LABEL[a] ?? a).join(", ") || "—"}</td>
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
