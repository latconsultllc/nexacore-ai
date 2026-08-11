import { demoStore } from "@/lib/demo-data/store";
import type { Call } from "@/lib/types/domain";

export interface OverviewKpis {
  callsAnswered: number;
  newLeads: number;
  appointmentsBooked: number;
  hotLeads: number;
  callsTransferred: number;
  afterHoursCalls: number;
  webConversations: number;
  walkthroughsBooked: number;
}

function withinDays(iso: string, days: number): boolean {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return new Date(iso).getTime() >= cutoff;
}

export function getOverviewKpis(organizationId: string, days: number): OverviewKpis {
  const calls = demoStore.callsFor(organizationId).filter((c) => withinDays(c.startedAt, days));
  const leads = demoStore
    .leadsFor(organizationId)
    .filter((l) => withinDays(l.createdAt, days));
  const appointments = demoStore
    .appointmentsFor(organizationId)
    .filter((a) => withinDays(a.createdAt, days));
  const webConvos = demoStore
    .webConversationsFor(organizationId)
    .filter((c) => withinDays(c.startedAt, days));
  const walkthroughs = demoStore.walkthroughs.filter(
    (w) => leads.some((l) => l.walkthroughId === w.id) || withinDays(w.createdAt, days)
  );

  return {
    callsAnswered: calls.length,
    newLeads: leads.length,
    appointmentsBooked: appointments.length,
    hotLeads: leads.filter((l) => l.temperature === "HOT").length,
    callsTransferred: calls.filter((c) => c.transferred).length,
    afterHoursCalls: calls.filter((c) => c.afterHours).length,
    webConversations: webConvos.length,
    walkthroughsBooked: walkthroughs.length,
  };
}

export function getCallsByDay(organizationId: string, days: number) {
  const calls = demoStore.callsFor(organizationId).filter((c) => withinDays(c.startedAt, days));
  const buckets = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const call of calls) {
    const key = call.startedAt.slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return Array.from(buckets.entries()).map(([date, count]) => ({
    date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    calls: count,
  }));
}

export function getDispositionBreakdown(organizationId: string, days: number) {
  const calls = demoStore.callsFor(organizationId).filter((c) => withinDays(c.startedAt, days));
  const counts = new Map<Call["disposition"], number>();
  for (const call of calls) {
    counts.set(call.disposition, (counts.get(call.disposition) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([disposition, count]) => ({
    disposition: disposition.replace(/_/g, " "),
    count,
  }));
}

export function getLeadsBySource(organizationId: string, days: number) {
  const leads = demoStore.leadsFor(organizationId).filter((l) => withinDays(l.createdAt, days));
  const counts = new Map<string, number>();
  for (const lead of leads) {
    counts.set(lead.source, (counts.get(lead.source) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([source, count]) => ({
    source: source.replace(/_/g, " "),
    count,
  }));
}

export function getRoiSnapshot(organizationId: string, days: number) {
  const org = demoStore.getOrganization(organizationId);
  const appointments = demoStore
    .appointmentsFor(organizationId)
    .filter((a) => withinDays(a.createdAt, days));
  const afterHoursCalls = demoStore
    .callsFor(organizationId)
    .filter((c) => withinDays(c.startedAt, days) && c.afterHours).length;

  const estimatedOpportunities = appointments.length;
  const estimatedPipelineValue = org
    ? Math.round(appointments.length * org.averageJobValue * org.estimatedCloseRate)
    : 0;

  return {
    appointmentsCaptured: appointments.length,
    afterHoursOpportunities: afterHoursCalls,
    estimatedOpportunities,
    estimatedPipelineValue,
    currency: org?.currency ?? "USD",
  };
}

export interface SpeedToLeadMetrics {
  averageAiResponseSeconds?: number;
  averageAppointmentBookingHours?: number;
  sampleSize: number;
}

// Lead received -> first AI response -> appointment booked, averaged across
// leads that have the relevant timestamps (see Lead.leadReceivedAt /
// firstAiResponseAt / appointmentBookedAt, set in lead-service.ts and
// internal-calendar-provider.ts).
export function getSpeedToLeadMetrics(organizationId: string): SpeedToLeadMetrics {
  const leads = demoStore.leadsFor(organizationId).filter((l) => l.leadReceivedAt && l.firstAiResponseAt);

  if (leads.length === 0) return { sampleSize: 0 };

  const responseSeconds = leads.map(
    (l) => (new Date(l.firstAiResponseAt!).getTime() - new Date(l.leadReceivedAt!).getTime()) / 1000
  );
  const averageAiResponseSeconds = Math.round(
    responseSeconds.reduce((sum, s) => sum + s, 0) / responseSeconds.length
  );

  const withBooking = leads.filter((l) => l.appointmentBookedAt);
  const averageAppointmentBookingHours =
    withBooking.length > 0
      ? Math.round(
          (withBooking.reduce(
            (sum, l) =>
              sum + (new Date(l.appointmentBookedAt!).getTime() - new Date(l.leadReceivedAt!).getTime()),
            0
          ) /
            withBooking.length /
            3_600_000) *
            10
        ) / 10
      : undefined;

  return { averageAiResponseSeconds, averageAppointmentBookingHours, sampleSize: leads.length };
}
