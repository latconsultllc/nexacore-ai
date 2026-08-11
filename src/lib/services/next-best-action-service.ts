import type { Lead } from "@/lib/types/domain";
import { demoStore } from "@/lib/demo-data/store";

// Deterministic "Next Best Action" per lead — rules only. The product spec
// explicitly forbids letting an LLM choose the action; Phase F's Growth
// Assistant may add a one-line AI-generated *explanation* of a rule's
// output, but never picks the action itself.
export interface NextBestAction {
  action: string;
  reason: string;
}

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

export function getNextBestAction(lead: Lead): NextBestAction {
  if (lead.pipelineStage === "WON" || lead.pipelineStage === "LOST") {
    return { action: "No action required", reason: `Lead is ${lead.pipelineStage.toLowerCase()}` };
  }

  if (lead.temperature === "HOT" && lead.pipelineStage === "NEW") {
    return { action: "Call now", reason: "Hot lead not yet contacted" };
  }

  const estimates = demoStore.estimatesForLead(lead.id);
  const unfollowedEstimate = estimates.find(
    (e) => e.status === "sent" && e.nextFollowUpAt && e.nextFollowUpAt <= new Date().toISOString()
  );
  if (unfollowedEstimate) {
    return {
      action: "Send estimate follow-up",
      reason: `Estimate sent ${daysSince(unfollowedEstimate.sentAt)} days ago with no response`,
    };
  }

  if (lead.pipelineStage === "APPOINTMENT_BOOKED" && !lead.appointmentBookedAt) {
    return { action: "Offer Tuesday appointment", reason: "Ready to book, no time confirmed yet" };
  }

  if (lead.pipelineStage === "REACTIVATION") {
    return { action: "Reactivate with seasonal offer", reason: "Flagged for database reactivation" };
  }

  if (lead.pipelineStage === "FOLLOW_UP" && daysSince(lead.updatedAt) >= 3) {
    return { action: "Call now", reason: `No contact in ${daysSince(lead.updatedAt)} days` };
  }

  if (lead.pipelineStage === "NEW") {
    return { action: "Send estimate follow-up", reason: "New lead awaiting first response" };
  }

  return { action: "Review lead", reason: "No urgent rule matched — check manually" };
}
