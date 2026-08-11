import { demoStore } from "@/lib/demo-data/store";
import { askGrowthAssistant } from "@/lib/services/growth-assistant-service";

export interface TodayActivityItem {
  occurredAt: string;
  label: string;
  detail?: string;
}

// Org-wide chronological activity feed for today, across every lead — a
// lighter, org-scoped cousin of timeline-service.ts's buildLeadTimeline
// (which is per-lead). Powers both the Command Center's "What NexaCore Did
// Today" card and the Growth Brief narrative below.
export function getTodayActivity(organizationId: string): TodayActivityItem[] {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startIso = startOfToday.toISOString();

  const items: TodayActivityItem[] = [];

  for (const lead of demoStore.leadsFor(organizationId)) {
    for (const event of lead.timeline_events) {
      if (event.occurredAt >= startIso) {
        items.push({ occurredAt: event.occurredAt, label: event.label, detail: event.detail });
      }
    }
  }
  for (const run of demoStore.automationRunsFor(organizationId)) {
    if (run.occurredAt >= startIso && run.status === "success") {
      const workflow = demoStore.getAutomationWorkflow(run.workflowId);
      items.push({ occurredAt: run.occurredAt, label: workflow ? workflow.name : "Automation ran" });
    }
  }

  return items.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

// AI-narrated summary of today's activity, grounded in the same real
// aggregates the Growth Assistant chat uses — never a template with
// fabricated numbers, always derived from buildGrowthContext() plus today's
// actual new-lead/won counts.
export async function getTodaysGrowthBrief(organizationId: string): Promise<string> {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startIso = startOfToday.toISOString();

  const newLeadsToday = demoStore.leadsFor(organizationId).filter((l) => l.createdAt >= startIso).length;
  const activityToday = getTodayActivity(organizationId).length;

  if (newLeadsToday === 0 && activityToday === 0) {
    return "No activity yet today. Once leads start coming in, this brief will summarize what NexaCore captured and followed up on.";
  }

  const result = await askGrowthAssistant(
    organizationId,
    `Summarize today's acquisition activity in 2-3 sentences for the business owner. Today so far: ${newLeadsToday} new lead(s), ${activityToday} activity event(s). Use the broader pipeline/campaign context to add one specific, useful detail — e.g. notable pipeline value or something that needs attention.`
  );
  return result.answer;
}
