import { demoStore, newId } from "@/lib/demo-data/store";
import { STANDARD_HOURS } from "@/lib/demo-data/seed";
import { consoleMessagingProvider } from "@/lib/providers/messaging/console-messaging-provider";
import { isTelnyxMessagingConfigured } from "@/lib/providers/messaging/config";
import { telnyxMessagingProvider } from "@/lib/providers/messaging/telnyx-messaging-provider";
import { syncAppointment, syncLead } from "@/lib/services/supabase-sync";
import { dispatchTrigger } from "@/lib/services/automation-engine";
import type { Appointment, BusinessHoursDay, Organization } from "@/lib/types/domain";
import type {
  AvailabilitySlot,
  BookAppointmentInput,
  BookAppointmentResult,
  CalendarProvider,
  CheckAvailabilityInput,
} from "./types";

async function sendBookingConfirmation(appointment: Appointment, org?: Organization): Promise<void> {
  if (!appointment.customerPhone) return;
  const provider = isTelnyxMessagingConfigured() ? telnyxMessagingProvider : consoleMessagingProvider;
  const when = new Date(appointment.startAt).toLocaleString("en-US", {
    weekday: "long",
    hour: "numeric",
    minute: "2-digit",
    timeZone: appointment.timezone,
  });
  await provider.sendSms({
    to: appointment.customerPhone,
    organizationId: appointment.organizationId,
    body: `Hi ${appointment.customerName.split(" ")[0]}, you're booked with ${org?.name ?? "us"} for ${appointment.serviceName} on ${when}. Reply or call us if you need to make a change.`,
  });
}

const DAY_KEYS: BusinessHoursDay["day"][] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]; // Date#getDay() order

function isWithinBusinessHours(date: Date, hours: BusinessHoursDay[]): boolean {
  const day = hours.find((h) => h.day === DAY_KEYS[date.getDay()]);
  if (!day || day.closed || !day.open || !day.close) return false;
  const [openH, openM] = day.open.split(":").map(Number);
  const [closeH, closeM] = day.close.split(":").map(Number);
  const minutes = date.getHours() * 60 + date.getMinutes();
  return minutes >= openH * 60 + openM && minutes < closeH * 60 + closeM;
}

// Generates candidate appointment slots against the org's actual configured
// hours (falling back to STANDARD_HOURS for orgs with no explicit override —
// see seed.businessHours) instead of a hardcoded Mon-Fri 9-5/Sat 9-2 shape,
// so e.g. a 24/7 org genuinely gets slots at any hour.
function nextBusinessSlots(fromDate: Date, count: number, hours: BusinessHoursDay[]): Date[] {
  const effectiveHours = hours.length > 0 ? hours : STANDARD_HOURS;
  const slots: Date[] = [];
  const candidate = new Date(fromDate);
  candidate.setMinutes(0, 0, 0);
  candidate.setHours(candidate.getHours() + 1);

  // Capped so an org with every day marked closed can't loop forever.
  for (let i = 0; slots.length < count && i < 24 * 14; i++) {
    if (isWithinBusinessHours(candidate, effectiveHours)) {
      slots.push(new Date(candidate));
    }
    candidate.setHours(candidate.getHours() + 2);
  }
  return slots;
}

export class InternalCalendarProvider implements CalendarProvider {
  name = "internal";

  async checkAvailability(input: CheckAvailabilityInput): Promise<AvailabilitySlot[]> {
    const service = demoStore.services.find((s) => s.id === input.serviceId);
    const duration = service?.durationMinutes ?? 60;
    const from = input.fromDate ? new Date(input.fromDate) : new Date();
    const hours = demoStore.businessHoursFor(input.organizationId);
    const candidates = nextBusinessSlots(from, (input.maxSlots ?? 3) * 3, hours);
    const existing = demoStore.appointmentsFor(input.organizationId);

    const free = candidates.filter((slot) => {
      const end = new Date(slot.getTime() + duration * 60000);
      return !existing.some((appt) => {
        const apptStart = new Date(appt.startAt);
        const apptEnd = new Date(appt.endAt);
        return slot < apptEnd && end > apptStart && appt.status !== "cancelled";
      });
    });

    return free.slice(0, input.maxSlots ?? 3).map((slot) => ({
      startAt: slot.toISOString(),
      endAt: new Date(slot.getTime() + duration * 60000).toISOString(),
    }));
  }

  async bookAppointment(input: BookAppointmentInput): Promise<BookAppointmentResult> {
    const service = demoStore.services.find((s) => s.id === input.serviceId);
    if (!service) return { success: false, error: "Unknown service" };

    const start = new Date(input.startAt);
    const end = new Date(start.getTime() + service.durationMinutes * 60000);
    const existing = demoStore.appointmentsFor(input.organizationId);
    const conflict = existing.some((appt) => {
      const apptStart = new Date(appt.startAt);
      const apptEnd = new Date(appt.endAt);
      return start < apptEnd && end > apptStart && appt.status !== "cancelled";
    });
    if (conflict) {
      return { success: false, error: "That time was just taken. Please pick another slot." };
    }

    const org = demoStore.getOrganization(input.organizationId);
    const appointmentId = newId();
    const appointment = demoStore.addAppointment({
      id: appointmentId,
      organizationId: input.organizationId,
      brandId: input.brandId,
      customerId: input.customerId,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      leadId: input.leadId,
      serviceId: service.id,
      serviceName: service.name,
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      timezone: org?.timezone ?? "America/New_York",
      status: "scheduled",
      source: input.source,
      notes: input.notes,
      createdAt: new Date().toISOString(),
    });
    void syncAppointment(appointment);
    void sendBookingConfirmation(appointment, org);

    if (input.leadId) {
      const lead = demoStore.getLead(input.leadId);
      if (lead) {
        lead.appointmentBookedAt = appointment.createdAt;
        if (lead.pipelineStage === "NEW" || lead.pipelineStage === "CONTACTED" || lead.pipelineStage === "QUALIFIED") {
          lead.pipelineStage = "APPOINTMENT_BOOKED";
        }
        lead.updatedAt = appointment.createdAt;
        void syncLead(lead);
      }
      void dispatchTrigger("appointment.booked", { organizationId: input.organizationId, leadId: input.leadId });
    }

    return { success: true, appointmentId };
  }

  async cancelAppointment(appointmentId: string) {
    const appt = demoStore.appointments.find((a) => a.id === appointmentId);
    if (!appt) return { success: false };
    appt.status = "cancelled";
    return { success: true };
  }

  async rescheduleAppointment(appointmentId: string, newStartAt: string): Promise<BookAppointmentResult> {
    const appt = demoStore.appointments.find((a) => a.id === appointmentId);
    if (!appt) return { success: false, error: "Appointment not found" };
    const service = demoStore.services.find((s) => s.id === appt.serviceId);
    const duration = service?.durationMinutes ?? 60;
    appt.startAt = new Date(newStartAt).toISOString();
    appt.endAt = new Date(new Date(newStartAt).getTime() + duration * 60000).toISOString();
    return { success: true, appointmentId };
  }
}

export const internalCalendarProvider = new InternalCalendarProvider();
