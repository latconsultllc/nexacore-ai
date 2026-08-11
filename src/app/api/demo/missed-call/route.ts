import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore, newId } from "@/lib/demo-data/store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { dispatchTrigger } from "@/lib/services/automation-engine";
import { syncCall, syncLead } from "@/lib/services/supabase-sync";
import type { Call } from "@/lib/types/domain";

// Simulates the "Missed Call -> Instant Opportunity" flagship flow: nothing
// else in this app ever produces a MISSED call today (mock-voice-provider
// always books-or-escalates, the real Telnyx webhook only ever wrote
// COMPLETED). This endpoint is the missing entry point — it creates a
// missed Call, attaches or creates a lead, and dispatches call.missed so the
// missed_call_recovery automation actually fires.
const BodySchema = z.object({
  organizationId: z.string(),
  leadId: z.string().optional(),
  callerName: z.string().optional(),
  callerPhone: z.string().optional(),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }

  const forwardedFor = request.headers.get("x-forwarded-for") ?? "anonymous";
  const rate = checkRateLimit(`demo-missed-call:${forwardedFor}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please slow down." }, { status: 429 });
  }

  const org = demoStore.getOrganization(parsed.data.organizationId);
  if (!org) {
    return NextResponse.json({ error: "Unknown organization" }, { status: 404 });
  }

  const now = new Date().toISOString();
  let leadId = parsed.data.leadId;
  const callerName = parsed.data.callerName ?? "New Caller";
  const callerPhone = parsed.data.callerPhone ?? (org.country === "CA" ? "+14165550199" : "+17045550199");

  if (!leadId) {
    const [firstName, ...rest] = callerName.split(" ");
    const lead = demoStore.upsertLead({
      id: newId(),
      organizationId: org.id,
      firstName,
      lastName: rest.join(" ") || undefined,
      phone: callerPhone,
      source: "VOICE_RECEPTIONIST",
      pipelineStage: "NEW",
      acquisitionSource: "PHONE",
      temperature: "WARM",
      qualificationScore: 40,
      qualificationReasons: ["Missed call — awaiting recovery outreach"],
      leadReceivedAt: now,
      voiceCallIds: [],
      appointmentIds: [],
      timeline_events: [],
      createdAt: now,
      updatedAt: now,
    });
    void syncLead(lead);
    leadId = lead.id;
  }

  const call: Call = {
    id: newId(),
    organizationId: org.id,
    provider: "mock",
    providerCallId: `demo_missed_${Date.now()}`,
    direction: "inbound",
    fromNumber: callerPhone,
    toNumber: (org.demoUsPhone || org.demoCaPhone) ?? org.mainPhone,
    callerName,
    startedAt: now,
    durationSeconds: 0,
    status: "MISSED",
    disposition: "NO_RESPONSE",
    urgencyLevel: "NORMAL",
    leadTemperature: "WARM",
    qualificationScore: 40,
    appointmentBooked: false,
    transferred: false,
    afterHours: !isBusinessHoursNow(),
    transcript: [],
    leadId,
    createdAt: now,
  };
  demoStore.calls.unshift(call);
  void syncCall(call);

  demoStore.addLeadTimelineEvent(leadId, {
    type: "missed_call_recovered",
    label: "Missed call — recovery in progress",
    detail: `Call from ${callerPhone}`,
    occurredAt: now,
  });

  await dispatchTrigger("call.missed", { organizationId: org.id, leadId });

  return NextResponse.json({ success: true, call, leadId });
}

function isBusinessHoursNow(): boolean {
  const hour = new Date().getHours();
  return hour >= 8 && hour < 18;
}
