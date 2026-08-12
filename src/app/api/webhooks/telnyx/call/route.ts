import { NextResponse } from "next/server";
import { getTelnyxClient } from "@/lib/telnyx/client";
import { demoStore, newId } from "@/lib/demo-data/store";
import { syncCall } from "@/lib/services/supabase-sync";
import { getCallForUpdate } from "@/lib/services/call-state-service";
import { markWebhookProcessed } from "@/lib/security/webhook-idempotency";
import { dispatchTrigger } from "@/lib/services/automation-engine";

// Telnyx Call Control + AI Assistant webhooks — configure this URL as the
// webhook target on your Telnyx Call Control App / AI Assistant (Mission
// Control > Voice/AI Assistants). Requires TELNYX_PUBLIC_KEY for signature
// verification (Mission Control > Keys & Credentials > Public Key).
// See nexacore-ai/README.md for full setup steps.

interface TelnyxCallEvent {
  data?: {
    id?: string;
    event_type?: string;
    occurred_at?: string;
    payload?: {
      call_control_id?: string;
      call_leg_id?: string;
      from?: string;
      to?: string;
      direction?: "incoming" | "outgoing";
      state?: string;
      hangup_cause?: string;
      duration_sec?: number;
      reason?: string;
      llm_model?: string;
      conversation_id?: string;
    };
  };
}

function findBrandByNumber(number: string | undefined) {
  if (!number) return undefined;
  return demoStore.brands.find((b) => b.phoneE164 === number);
}

function findOrgByNumber(number: string | undefined) {
  if (!number) return undefined;
  const brand = findBrandByNumber(number);
  if (brand) return demoStore.getOrganization(brand.organizationId);
  return demoStore.organizations.find(
    (org) => org.mainPhone === number || org.demoUsPhone === number || org.demoCaPhone === number
  );
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  let event: TelnyxCallEvent;
  try {
    event = getTelnyxClient().webhooks.unwrap(rawBody, { headers }) as TelnyxCallEvent;
  } catch (err) {
    console.error("[telnyx/webhooks/call] signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const eventId = event.data?.id;
  const eventType = event.data?.event_type;
  const payload = event.data?.payload;

  if (!eventId || !eventType || !payload) {
    return NextResponse.json({ received: true });
  }
  if (!(await markWebhookProcessed("telnyx-call", eventId, eventType))) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const now = new Date().toISOString();

  switch (eventType) {
    case "call.initiated": {
      if (payload.direction !== "incoming" || !payload.call_control_id) break;
      const org = findOrgByNumber(payload.to);
      if (!org) {
        console.warn("[telnyx/webhooks/call] no organization matched inbound number:", payload.to);
        break;
      }
      const brand = findBrandByNumber(payload.to);
      const call = {
        id: newId(),
        organizationId: org.id,
        brandId: brand?.id,
        provider: "telnyx" as const,
        providerCallId: payload.call_control_id,
        direction: "inbound" as const,
        fromNumber: payload.from ?? "unknown",
        toNumber: payload.to ?? org.mainPhone,
        startedAt: event.data?.occurred_at ?? now,
        durationSeconds: 0,
        status: "IN_PROGRESS" as const,
        disposition: "OTHER" as const,
        urgencyLevel: "NORMAL" as const,
        leadTemperature: "UNKNOWN" as const,
        qualificationScore: 0,
        appointmentBooked: false,
        transferred: false,
        afterHours: false,
        transcript: [],
        createdAt: now,
      };
      demoStore.calls.unshift(call);
      void syncCall(call);
      break;
    }

    case "call.answered": {
      const call = await getCallForUpdate(payload.call_control_id ?? "");
      if (call) call.answeredAt = now;
      break;
    }

    case "call.hangup": {
      const call = await getCallForUpdate(payload.call_control_id ?? "");
      if (!call) break;
      call.endedAt = now;
      // A hangup with no answeredAt is a missed call — the exact case
      // Missed Call Recovery (see automation-engine.ts) exists for, matching
      // the demo-simulation path at /api/demo/missed-call/route.ts.
      call.status = call.answeredAt ? "COMPLETED" : "MISSED";
      call.durationSeconds = call.answeredAt
        ? Math.max(0, Math.round((new Date(now).getTime() - new Date(call.answeredAt).getTime()) / 1000))
        : 0;
      void syncCall(call);
      if (call.status === "MISSED") {
        void dispatchTrigger("call.missed", { organizationId: call.organizationId, leadId: call.leadId });
      }
      break;
    }

    case "call.conversation.ended": {
      // AI Assistant conversation summary — see Telnyx AI Assistants docs for
      // configuring the assistant + its webhook tools.
      const call = await getCallForUpdate(payload.call_control_id ?? "");
      if (call && payload.duration_sec) {
        call.durationSeconds = payload.duration_sec;
        void syncCall(call);
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
