import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore } from "@/lib/demo-data/store";
import { internalCalendarProvider } from "@/lib/providers/calendar/internal-calendar-provider";
import { createOrUpdateLeadFromFacts } from "@/lib/services/lead-service";
import { ConciergeKnownFactsSchema } from "@/lib/schemas/concierge";

// Single dispatch endpoint for Telnyx AI Assistant "webhook" tools — see
// nexacore-ai/README.md for how to configure each tool (check_service_area,
// check_availability, book_appointment, create_lead, request_human_transfer)
// on the assistant in the Telnyx dashboard to POST here with
// { tool: "<name>", organizationId, ...params }. Deterministic business
// logic (availability, booking, service area) always runs through the same
// InternalCalendarProvider / lead-service used by the web concierge and
// /demo — the assistant only supplies natural-language understanding.
//
// Telnyx sends the call's call_control_id in the x-telnyx-call-control-id
// header for async webhook tools — read it here if you need to correlate
// this tool call back to a specific in-progress Call record.

const ToolRequestSchema = z.discriminatedUnion("tool", [
  z.object({
    tool: z.literal("check_service_area"),
    organizationId: z.string(),
    city: z.string().optional(),
    postalCode: z.string().optional(),
  }),
  z.object({
    tool: z.literal("check_availability"),
    organizationId: z.string(),
    serviceId: z.string(),
  }),
  z.object({
    tool: z.literal("book_appointment"),
    organizationId: z.string(),
    serviceId: z.string(),
    startAt: z.string(),
    customerName: z.string(),
    customerPhone: z.string(),
  }),
  z.object({
    tool: z.literal("create_lead"),
    organizationId: z.string(),
    facts: ConciergeKnownFactsSchema,
  }),
]);

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ToolRequestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tool request", issues: parsed.error.issues }, { status: 400 });
  }

  const input = parsed.data;

  switch (input.tool) {
    case "check_service_area": {
      const areas = demoStore.serviceAreasFor(input.organizationId);
      const match = areas.find(
        (a) =>
          (input.city && a.city.toLowerCase() === input.city.toLowerCase()) ||
          (input.postalCode && a.postalPrefixes.some((p) => input.postalCode!.toUpperCase().startsWith(p)))
      );
      return NextResponse.json({
        inServiceArea: Boolean(match),
        matchedCity: match?.city,
      });
    }

    case "check_availability": {
      const slots = await internalCalendarProvider.checkAvailability({
        organizationId: input.organizationId,
        serviceId: input.serviceId,
        maxSlots: 3,
      });
      return NextResponse.json({ slots });
    }

    case "book_appointment": {
      const result = await internalCalendarProvider.bookAppointment({
        organizationId: input.organizationId,
        serviceId: input.serviceId,
        startAt: input.startAt,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        source: "AI Receptionist",
      });
      return NextResponse.json(result);
    }

    case "create_lead": {
      const lead = createOrUpdateLeadFromFacts({
        organizationId: input.organizationId,
        facts: input.facts,
        source: "VOICE_RECEPTIONIST",
      });
      return NextResponse.json({ leadId: lead.id });
    }
  }
}
