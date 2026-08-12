import { demoStore } from "@/lib/demo-data/store";
import { getAppointmentsForLead, getCallsForLead, getLeadTimelineEvents, getOrgWebConversation } from "@/lib/services/org-data-service";
import type { Lead } from "@/lib/types/domain";

export interface TimelineItem {
  occurredAt: string;
  label: string;
  detail?: string;
  channel: "web" | "voice" | "sales" | "system" | "attribution";
}

const TOUCHPOINT_LABEL: Record<string, string> = {
  page_view: "Landing page visited",
  ad_click: "Ad clicked",
  form_submit: "Form submitted",
  call: "Phone touchpoint",
  sms: "SMS touchpoint",
  web_chat: "Web chat touchpoint",
  email_open: "Email opened",
};

// Builds the unified customer timeline (web session -> lead -> voice -> sales)
// described in docs/architecture.md. This is what makes NexaCore feel like
// one system rather than several disconnected tools.
//
// Async because for a real (non-demo) org, calls/appointments/web
// conversations only live durably in Supabase — see org-data-service.ts.
// Attribution touchpoints and sales walkthroughs stay demoStore-only
// (NexaCore's own growth/sales features, explicitly out of scope for real
// tenants in this pass); they simply contribute no items for a real org
// with no seeded data, which is correct, not broken.
export async function buildLeadTimeline(lead: Lead): Promise<TimelineItem[]> {
  const items: TimelineItem[] = [];

  items.push({
    occurredAt: lead.createdAt,
    label: "Lead created",
    detail: `Source: ${lead.source.replace(/_/g, " ")} · Acquisition: ${lead.acquisitionSource.replace(/_/g, " ")}`,
    channel: "system",
  });

  for (const touchpoint of demoStore.attributionTouchpointsFor(lead.id)) {
    const campaign = touchpoint.campaignId ? demoStore.getCampaign(touchpoint.campaignId) : undefined;
    items.push({
      occurredAt: touchpoint.occurredAt,
      label: TOUCHPOINT_LABEL[touchpoint.type] ?? "Touchpoint",
      detail: campaign
        ? `${touchpoint.acquisitionSource.replace(/_/g, " ")} — ${campaign.name}`
        : touchpoint.acquisitionSource.replace(/_/g, " "),
      channel: "attribution",
    });
  }

  const timelineEvents = await getLeadTimelineEvents(lead.organizationId, lead.id);
  for (const evt of timelineEvents) {
    items.push({
      occurredAt: evt.occurredAt,
      label: evt.label,
      detail: evt.detail,
      channel: evt.type.startsWith("voice") ? "voice" : "web",
    });
  }

  if (lead.webConversationId) {
    const conv = await getOrgWebConversation(lead.organizationId, lead.webConversationId);
    if (conv) {
      items.push({
        occurredAt: conv.startedAt,
        label: "Opened Talk to NexaCore AI",
        detail: conv.landingPage ? `From ${conv.landingPage}` : undefined,
        channel: "web",
      });
      for (const msg of conv.messages) {
        items.push({
          occurredAt: msg.createdAt,
          label: msg.role === "visitor" ? "Visitor message" : "AI concierge reply",
          detail: msg.content,
          channel: "web",
        });
      }
    }
  }

  const calls = await getCallsForLead(lead.organizationId, lead.id);
  for (const call of calls) {
    items.push({
      occurredAt: call.startedAt,
      label: `Voice call — ${call.analysis?.requestedService ?? "General inquiry"}`,
      detail: call.analysis?.summary,
      channel: "voice",
    });
  }

  const appointments = await getAppointmentsForLead(lead.organizationId, lead.id);
  for (const appt of appointments) {
    items.push({
      occurredAt: appt.createdAt,
      label: `Appointment booked — ${appt.serviceName}`,
      detail: new Date(appt.startAt).toLocaleString("en-US", {
        weekday: "long",
        hour: "numeric",
        minute: "2-digit",
        timeZone: appt.timezone,
      }),
      channel: "voice",
    });
  }

  if (lead.walkthroughId) {
    const walkthrough = demoStore.walkthroughs.find((w) => w.id === lead.walkthroughId);
    if (walkthrough) {
      items.push({
        occurredAt: walkthrough.createdAt,
        label: "NexaCore walkthrough booked",
        detail: new Date(walkthrough.startAt).toLocaleString("en-US", {
          weekday: "long",
          hour: "numeric",
          minute: "2-digit",
        }),
        channel: "sales",
      });
    }
  }

  return items.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
}
