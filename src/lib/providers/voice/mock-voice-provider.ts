import { demoStore, newId } from "@/lib/demo-data/store";
import { internalCalendarProvider } from "@/lib/providers/calendar/internal-calendar-provider";
import { syncCall, syncLead } from "@/lib/services/supabase-sync";
import type { Call, TranscriptTurn } from "@/lib/types/domain";
import type {
  RunDemoScenarioInput,
  RunDemoScenarioResult,
  VoiceProvider,
} from "./types";

interface ScenarioDef {
  id: string;
  label: string;
  intent: string;
  urgency: Call["urgencyLevel"];
  emergency?: boolean;
}

export const DEMO_SCENARIOS: Record<string, ScenarioDef[]> = {
  HVAC: [
    { id: "ac-stopped", label: "AC stopped working", intent: "My AC stopped working this morning and the house is getting really hot.", urgency: "HIGH" },
    { id: "furnace-problem", label: "Furnace problem", intent: "My furnace isn't heating and it's freezing in here.", urgency: "HIGH" },
    { id: "maintenance", label: "Maintenance", intent: "I'd like to schedule our annual HVAC maintenance.", urgency: "NORMAL" },
    { id: "after-hours-emergency", label: "After-hours emergency", intent: "There's a burning smell coming from the furnace right now.", urgency: "EMERGENCY", emergency: true },
  ],
  Plumbing: [
    { id: "kitchen-leak", label: "Kitchen leak", intent: "There's a leak under my kitchen sink and water is pooling on the floor.", urgency: "HIGH" },
    { id: "blocked-drain", label: "Blocked drain", intent: "My bathroom drain is completely blocked.", urgency: "NORMAL" },
    { id: "water-heater", label: "Water heater", intent: "My water heater stopped producing hot water.", urgency: "NORMAL" },
    { id: "emergency-flooding", label: "Emergency flooding", intent: "A pipe just burst in my basement and it's flooding fast.", urgency: "EMERGENCY", emergency: true },
  ],
};

function findScenario(industry: string, scenarioId: string): ScenarioDef {
  const list = DEMO_SCENARIOS[industry] ?? DEMO_SCENARIOS.HVAC;
  return list.find((s) => s.id === scenarioId) ?? list[0];
}

export class MockVoiceProvider implements VoiceProvider {
  name = "mock";

  async getDemoNumber(organizationId: string): Promise<string | undefined> {
    const org = demoStore.getOrganization(organizationId);
    return org?.demoUsPhone ?? org?.demoCaPhone;
  }

  async runDemoScenario(input: RunDemoScenarioInput): Promise<RunDemoScenarioResult> {
    const org = demoStore.getOrganization(input.organizationId);
    if (!org) throw new Error("Unknown organization");
    const services = demoStore.servicesFor(org.id);
    const scenario = findScenario(org.industry, input.scenarioId);
    const service =
      services.find((s) => s.isEmergencyService === Boolean(scenario.emergency)) ?? services[0];

    const startedAt = new Date().toISOString();
    const transcript: TranscriptTurn[] = [
      { speaker: "assistant", text: `Thanks for calling ${org.name}. I'm the virtual receptionist. How can I help you today?`, timestamp: startedAt },
      { speaker: "caller", text: scenario.intent, timestamp: startedAt },
    ];

    if (scenario.emergency) {
      transcript.push({
        speaker: "assistant",
        text: "I understand this is urgent. If anyone is in immediate danger, please hang up and dial 911 first. I'm flagging this for our on-call team right now and will get someone out as fast as possible.",
        timestamp: startedAt,
      });
    } else {
      transcript.push({
        speaker: "assistant",
        text: `I can help with that. Let me check the schedule for ${service.name.toLowerCase()}.`,
        timestamp: startedAt,
      });
    }

    const slots = await internalCalendarProvider.checkAvailability({
      organizationId: org.id,
      serviceId: service.id,
      maxSlots: 3,
    });
    const chosen = slots[0];
    let appointmentId: string | undefined;
    if (chosen) {
      const booking = await internalCalendarProvider.bookAppointment({
        organizationId: org.id,
        serviceId: service.id,
        startAt: chosen.startAt,
        customerName: "Demo Caller",
        customerPhone: org.country === "CA" ? "+14165550100" : "+17045550100",
        source: "AI Receptionist",
        notes: `Demo scenario: ${scenario.label}`,
        leadId: input.leadId,
      });
      appointmentId = booking.appointmentId;
      const when = new Date(chosen.startAt).toLocaleString("en-US", {
        weekday: "long",
        hour: "numeric",
        minute: "2-digit",
        timeZone: org.timezone,
      });
      transcript.push({
        speaker: "assistant",
        text: `I have an opening ${when}. I've booked that for you and you'll get a text confirmation shortly.`,
        timestamp: new Date().toISOString(),
      });
    }

    const endedAt = new Date().toISOString();
    const durationSeconds = Math.max(
      45,
      Math.round((new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 1000) + 90
    );

    const call: Call = {
      id: newId(),
      organizationId: org.id,
      provider: "mock",
      providerCallId: `demo_live_${Date.now()}`,
      direction: "inbound",
      fromNumber: org.country === "CA" ? "+14165550100" : "+17045550100",
      toNumber: (org.demoUsPhone || org.demoCaPhone) ?? org.mainPhone,
      callerName: "Demo Caller",
      startedAt,
      answeredAt: startedAt,
      endedAt,
      durationSeconds,
      status: "COMPLETED",
      disposition: scenario.emergency
        ? "EMERGENCY_ESCALATED"
        : appointmentId
          ? "APPOINTMENT_BOOKED"
          : "MESSAGE_TAKEN",
      urgencyLevel: scenario.urgency,
      leadTemperature: scenario.emergency || scenario.urgency === "HIGH" ? "HOT" : "WARM",
      qualificationScore: scenario.emergency ? 95 : appointmentId ? 82 : 60,
      appointmentBooked: Boolean(appointmentId),
      appointmentId,
      transferred: Boolean(scenario.emergency),
      transferDestination: scenario.emergency ? "On-call Technician" : undefined,
      afterHours: !isBusinessHoursNow(),
      transcript,
      analysis: {
        summary: `Demo caller reported "${scenario.label}". ${appointmentId ? `Booked ${service.name}.` : "Escalated for immediate follow-up."}`,
        callerIntent: scenario.intent,
        requestedService: service.name,
        urgency: scenario.urgency,
        leadTemperature: scenario.emergency ? "HOT" : "WARM",
        qualificationScore: scenario.emergency ? 95 : 78,
        sentiment: "neutral",
        appointmentBooked: Boolean(appointmentId),
        transferOccurred: Boolean(scenario.emergency),
        followUpRequired: true,
        nextAction: scenario.emergency ? "On-call technician dispatched" : "None — appointment confirmed",
      },
      leadId: input.leadId,
      createdAt: startedAt,
    };

    demoStore.calls.unshift(call);
    void syncCall(call);

    if (input.leadId) {
      const lead = demoStore.getLead(input.leadId);
      if (lead) {
        lead.voiceCallIds.push(call.id);
        if (appointmentId) lead.appointmentIds.push(appointmentId);
        lead.qualificationScore = call.qualificationScore;
        lead.temperature = call.leadTemperature;
        lead.qualificationReasons = [
          `Voice call — ${scenario.label}`,
          call.analysis?.nextAction ?? "Qualified by AI voice receptionist",
        ];
        if (lead.pipelineStage === "NEW" || lead.pipelineStage === "CONTACTED") {
          lead.pipelineStage = "QUALIFIED";
        }
        lead.updatedAt = endedAt;
        void syncLead(lead);
        demoStore.addLeadTimelineEvent(input.leadId, {
          type: "voice_demo_completed",
          label: `Voice demo completed — ${scenario.label}`,
          detail: call.analysis?.summary,
          occurredAt: endedAt,
        });
      }
    }

    return { call };
  }
}

function isBusinessHoursNow(): boolean {
  const hour = new Date().getHours();
  return hour >= 8 && hour < 18;
}

export const mockVoiceProvider = new MockVoiceProvider();
