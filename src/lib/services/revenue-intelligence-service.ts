import { demoStore } from "@/lib/demo-data/store";

export interface LostRevenueIntelligence {
  neverBookedCount: number;
  neverBookedValue: number;
  unfollowedEstimatesCount: number;
  unfollowedEstimatesValue: number;
  unrecoveredMissedCallsCount: number;
  unrecoveredMissedCallsValue: number;
}

const STALE_DAYS = 3;

// "Opportunities You May Be Losing" — every figure here is derived from
// real store queries (never a fabricated number), feeding the Growth AI
// context (growth-assistant-service.ts) and the /admin/lost-leads screen.
export function getLostRevenueIntelligence(organizationId: string): LostRevenueIntelligence {
  const now = new Date();
  const staleCutoff = new Date(now.getTime() - STALE_DAYS * 86_400_000).toISOString();

  const leads = demoStore.leadsFor(organizationId);
  const neverBooked = leads.filter(
    (l) => ["NEW", "CONTACTED", "FOLLOW_UP"].includes(l.pipelineStage) && l.updatedAt < staleCutoff
  );

  const estimates = demoStore.estimatesFor(organizationId);
  const unfollowedEstimates = estimates.filter(
    (e) => e.status === "sent" && e.nextFollowUpAt && e.nextFollowUpAt <= now.toISOString()
  );

  const calls = demoStore.callsFor(organizationId);
  const unrecoveredMissedCalls = calls.filter((c) => {
    if (c.status !== "MISSED") return false;
    const lead = c.leadId ? demoStore.getLead(c.leadId) : undefined;
    // "Recovered" = the lead moved past NEW after the missed call.
    return !lead || lead.pipelineStage === "NEW";
  });

  return {
    neverBookedCount: neverBooked.length,
    neverBookedValue: neverBooked.reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0),
    unfollowedEstimatesCount: unfollowedEstimates.length,
    unfollowedEstimatesValue: unfollowedEstimates.reduce((sum, e) => sum + e.estimatedValue, 0),
    unrecoveredMissedCallsCount: unrecoveredMissedCalls.length,
    unrecoveredMissedCallsValue: unrecoveredMissedCalls.reduce((sum, c) => {
      const lead = c.leadId ? demoStore.getLead(c.leadId) : undefined;
      return sum + (lead?.estimatedValue ?? 0);
    }, 0),
  };
}
