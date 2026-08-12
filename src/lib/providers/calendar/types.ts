export interface AvailabilitySlot {
  startAt: string; // ISO
  endAt: string; // ISO
}

export interface CheckAvailabilityInput {
  organizationId: string;
  serviceId: string;
  fromDate?: string;
  maxSlots?: number;
}

export interface BookAppointmentInput {
  organizationId: string;
  serviceId: string;
  startAt: string;
  customerName: string;
  customerPhone: string;
  customerId?: string;
  leadId?: string;
  brandId?: string;
  source: "AI Receptionist" | "Staff" | "Website" | "Import";
  notes?: string;
}

export interface BookAppointmentResult {
  success: boolean;
  appointmentId?: string;
  error?: string;
}

// CalendarProvider handles customer-facing job scheduling (not sales demos —
// see SalesSchedulingProvider for that). Default implementation is
// InternalCalendarProvider, backed by the demo data store / Supabase.
export interface CalendarProvider {
  name: string;
  checkAvailability(input: CheckAvailabilityInput): Promise<AvailabilitySlot[]>;
  bookAppointment(input: BookAppointmentInput): Promise<BookAppointmentResult>;
  cancelAppointment(appointmentId: string): Promise<{ success: boolean }>;
  rescheduleAppointment(
    appointmentId: string,
    newStartAt: string
  ): Promise<BookAppointmentResult>;
}
