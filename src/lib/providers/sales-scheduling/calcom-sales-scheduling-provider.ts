import { demoStore, newId } from "@/lib/demo-data/store";
import type {
  BookSalesDemoInput,
  BookSalesDemoResult,
  SalesSchedulingProvider,
  SalesSlot,
} from "./types";

// Cal.com API v2. Docs: https://cal.com/docs/api-reference/v2
// Each endpoint requires its own cal-api-version header value — these are
// the versions documented for /v2/slots and /v2/bookings respectively as of
// this build; verify against current docs if Cal.com ships a new version.
const CALCOM_BASE_URL = "https://api.cal.com/v2";
const SLOTS_API_VERSION = "2024-09-04";
const BOOKINGS_API_VERSION = "2026-02-25";
const DEFAULT_TIMEZONE = "America/New_York";

interface CalComSlotsResponse {
  status: string;
  data: Record<string, { start: string; end?: string }[]>;
}

interface CalComBookingResponse {
  status: string;
  data: {
    id: number;
    uid: string;
    start: string;
    end: string;
  };
}

function formatLabel(date: Date, timezone: string): string {
  const weekday = date.toLocaleDateString("en-US", { weekday: "long", timeZone: timezone });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
  });
  return `${weekday} ${time}`;
}

export class CalComSalesSchedulingProvider implements SalesSchedulingProvider {
  name = "calcom";

  private apiKey = process.env.CALCOM_API_KEY!;
  private eventTypeId = process.env.CALCOM_EVENT_TYPE_ID!;

  async checkAvailability(timezone: string): Promise<SalesSlot[]> {
    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + 14);

    const params = new URLSearchParams({
      eventTypeId: this.eventTypeId,
      start: start.toISOString(),
      end: end.toISOString(),
      timeZone: timezone || DEFAULT_TIMEZONE,
      format: "range",
    });

    const res = await fetch(`${CALCOM_BASE_URL}/slots?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "cal-api-version": SLOTS_API_VERSION,
      },
    });

    if (!res.ok) {
      console.error("[calcom] checkAvailability failed:", res.status, await res.text());
      return [];
    }

    const json: CalComSlotsResponse = await res.json();
    const slots: SalesSlot[] = [];
    for (const daySlots of Object.values(json.data)) {
      for (const slot of daySlots) {
        if (slots.length >= 3) break;
        const startDate = new Date(slot.start);
        slots.push({
          startAt: slot.start,
          endAt: slot.end ?? new Date(startDate.getTime() + 30 * 60000).toISOString(),
          label: formatLabel(startDate, timezone || DEFAULT_TIMEZONE),
        });
      }
      if (slots.length >= 3) break;
    }
    return slots;
  }

  async bookDemo(input: BookSalesDemoInput): Promise<BookSalesDemoResult> {
    const res = await fetch(`${CALCOM_BASE_URL}/bookings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "cal-api-version": BOOKINGS_API_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        eventTypeId: Number(this.eventTypeId),
        start: input.slotIso,
        attendee: {
          name: input.name,
          email: input.email,
          timeZone: DEFAULT_TIMEZONE,
        },
        metadata: input.company ? { company: input.company } : undefined,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("[calcom] bookDemo failed:", res.status, errorText);
      return {
        success: false,
        error: "Couldn't reach the scheduling system. Please try again.",
        fallbackBookingUrl: process.env.NEXT_PUBLIC_CALCOM_BOOKING_URL,
      };
    }

    const json: CalComBookingResponse = await res.json();
    const walkthroughId = newId();
    demoStore.addWalkthrough({
      id: walkthroughId,
      leadId: input.leadId,
      name: input.name,
      email: input.email,
      company: input.company,
      startAt: json.data.start,
      endAt: json.data.end,
      timezone: DEFAULT_TIMEZONE,
      status: "scheduled",
      provider: "calcom",
      createdAt: new Date().toISOString(),
    });

    if (input.leadId) {
      const lead = demoStore.getLead(input.leadId);
      if (lead) {
        lead.walkthroughId = walkthroughId;
        lead.pipelineStage = "APPOINTMENT_BOOKED";
        demoStore.addLeadTimelineEvent(input.leadId, {
          type: "walkthrough_booked",
          label: `Walkthrough booked for ${formatLabel(new Date(json.data.start), DEFAULT_TIMEZONE)}`,
          occurredAt: new Date().toISOString(),
        });
      }
    }

    return { success: true, walkthroughId };
  }
}

export const calComSalesSchedulingProvider = new CalComSalesSchedulingProvider();
