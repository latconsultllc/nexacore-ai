import { NextResponse } from "next/server";
import { getTelnyxClient } from "@/lib/telnyx/client";
import { markWebhookProcessed } from "@/lib/security/webhook-idempotency";

// Telnyx Messaging webhooks (message.sent, message.finalized, message.received).
// Configure this URL on your Telnyx Messaging Profile's inbound webhook.

interface TelnyxMessageEvent {
  data?: {
    id?: string;
    event_type?: string;
    payload?: {
      id?: string;
      direction?: "inbound" | "outbound";
      from?: { phone_number?: string };
      to?: { phone_number?: string }[];
      text?: string;
      to_status?: string;
    };
  };
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  let event: TelnyxMessageEvent;
  try {
    event = getTelnyxClient().webhooks.unwrap(rawBody, { headers }) as TelnyxMessageEvent;
  } catch (err) {
    console.error("[telnyx/webhooks/message] signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const eventId = event.data?.id;
  if (!eventId) return NextResponse.json({ received: true });
  const eventType = event.data?.event_type;
  if (!(await markWebhookProcessed("telnyx-message", eventId, eventType))) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const payload = event.data?.payload;

  if (eventType === "message.received" && payload?.direction === "inbound") {
    // Inbound SMS replies (e.g. "C" to cancel, a question after a booking
    // confirmation) aren't routed into a conversation yet in this build —
    // logged for now. A full implementation would match `from` to a lead/
    // customer and append to their timeline, or hand off to the concierge.
    console.log(
      `[telnyx-sms-inbound] from=${payload.from?.phone_number} text="${payload.text}"`
    );
  }

  return NextResponse.json({ received: true });
}
