import { demoStore, newId } from "@/lib/demo-data/store";
import type {
  BookSalesDemoInput,
  BookSalesDemoResult,
  SalesSchedulingProvider,
  SalesSlot,
} from "./types";

const TZ_ABBREV: Record<string, string> = {
  "America/New_York": "ET",
  "America/Toronto": "ET",
  "America/Chicago": "CT",
  "America/Denver": "MT",
  "America/Los_Angeles": "PT",
  "America/Vancouver": "PT",
};

function formatLabel(date: Date, timezone: string): string {
  const weekday = date.toLocaleDateString("en-US", { weekday: "long", timeZone: timezone });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
  });
  return `${weekday} ${time} ${TZ_ABBREV[timezone] ?? ""}`.trim();
}

// MockSalesSchedulingProvider stands in for Cal.com in Demo Mode / local dev.
// CalComSalesSchedulingProvider is the production target (see docs/architecture.md).
export class MockSalesSchedulingProvider implements SalesSchedulingProvider {
  name = "mock";

  async checkAvailability(timezone: string): Promise<SalesSlot[]> {
    const slots: SalesSlot[] = [];
    const base = new Date();
    base.setMinutes(0, 0, 0);
    base.setDate(base.getDate() + 1);
    const hours = [13, 14, 15, 16];
    let dayOffset = 1;
    while (slots.length < 3) {
      const day = new Date();
      day.setDate(day.getDate() + dayOffset);
      const weekday = day.getDay();
      if (weekday !== 0 && weekday !== 6) {
        for (const h of hours) {
          if (slots.length >= 3) break;
          const start = new Date(day);
          start.setHours(h, 30, 0, 0);
          const end = new Date(start.getTime() + 30 * 60000);
          slots.push({
            startAt: start.toISOString(),
            endAt: end.toISOString(),
            label: formatLabel(start, timezone),
          });
        }
      }
      dayOffset += 1;
    }
    return slots;
  }

  async bookDemo(input: BookSalesDemoInput): Promise<BookSalesDemoResult> {
    const start = new Date(input.slotIso);
    if (Number.isNaN(start.getTime())) {
      return { success: false, error: "Invalid time slot" };
    }
    const walkthroughId = newId();
    demoStore.addWalkthrough({
      id: walkthroughId,
      leadId: input.leadId,
      name: input.name,
      email: input.email,
      company: input.company,
      startAt: start.toISOString(),
      endAt: new Date(start.getTime() + 30 * 60000).toISOString(),
      timezone: "America/New_York",
      status: "scheduled",
      provider: "mock",
      createdAt: new Date().toISOString(),
    });
    if (input.leadId) {
      const lead = demoStore.getLead(input.leadId);
      if (lead) {
        lead.walkthroughId = walkthroughId;
        lead.pipelineStage = "APPOINTMENT_BOOKED";
        demoStore.addLeadTimelineEvent(input.leadId, {
          type: "walkthrough_booked",
          label: `Walkthrough booked for ${formatLabel(start, "America/New_York")}`,
          occurredAt: new Date().toISOString(),
        });
      }
    }
    return { success: true, walkthroughId };
  }
}

export const mockSalesSchedulingProvider = new MockSalesSchedulingProvider();
