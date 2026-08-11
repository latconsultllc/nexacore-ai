import { demoStore } from "@/lib/demo-data/store";
import { getNextBestAction } from "@/lib/services/next-best-action-service";

export interface RevenueAction {
  leadId: string;
  leadName: string;
  action: string;
  reason: string;
  estimatedValue?: number;
  urgent: boolean;
}

// "Revenue Actions" — deterministic priority queue (rules only, see
// next-best-action-service.ts), sorted by urgency then estimated value so
// the highest-stakes items surface first, e.g. "Call Sarah — AC
// replacement — $9,500".
export function getRevenueActions(organizationId: string, limit = 8): RevenueAction[] {
  const leads = demoStore
    .leadsFor(organizationId)
    .filter((l) => l.pipelineStage !== "WON" && l.pipelineStage !== "LOST");

  const actions: RevenueAction[] = leads.map((lead) => {
    const { action, reason } = getNextBestAction(lead);
    return {
      leadId: lead.id,
      leadName: [lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead",
      action,
      reason,
      estimatedValue: lead.estimatedValue,
      urgent: action === "Call now" || lead.temperature === "HOT",
    };
  });

  return actions
    .filter((a) => a.action !== "No action required" && a.action !== "Review lead")
    .sort((a, b) => {
      if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
      return (b.estimatedValue ?? 0) - (a.estimatedValue ?? 0);
    })
    .slice(0, limit);
}
