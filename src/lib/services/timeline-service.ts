import { demoStore } from "@/lib/demo-data/store";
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
export function buildLeadTimeline(lead: Lead): TimelineItem[] {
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

  for (const evt of lead.timeline_events) {
    items.push({
      occurredAt: evt.occurredAt,
      label: evt.label,
      detail: evt.detail,
      channel: evt.type.startsWith("voice") ? "voice" : "web",
    });
  }

  if (lead.webConversationId) {
    const conv = demoStore.getWebConversation(lead.webConversationId);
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

  for (const callId of lead.voiceCallIds) {
    const call = demoStore.getCall(callId);
    if (call) {
      items.push({
        occurredAt: call.startedAt,
        label: `Voice call — ${call.analysis?.requestedService ?? "General inquiry"}`,
        detail: call.analysis?.summary,
        channel: "voice",
      });
    }
  }

  for (const apptId of lead.appointmentIds) {
    const appt = demoStore.appointments.find((a) => a.id === apptId);
    if (appt) {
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
