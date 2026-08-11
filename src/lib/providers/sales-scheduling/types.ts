export interface SalesSlot {
  startAt: string;
  endAt: string;
  label: string; // e.g. "Tuesday 1:30 PM ET"
}

export interface BookSalesDemoInput {
  slotIso: string;
  name: string;
  email: string;
  company?: string;
  leadId?: string;
}

export interface BookSalesDemoResult {
  success: boolean;
  walkthroughId?: string;
  error?: string;
  fallbackBookingUrl?: string;
}

// Sales walkthrough scheduling is intentionally separate from customer job
// scheduling (CalendarProvider). Production target is Cal.com
// (CalComSalesSchedulingProvider); Demo Mode uses MockSalesSchedulingProvider.
export interface SalesSchedulingProvider {
  name: string;
  checkAvailability(timezone: string): Promise<SalesSlot[]>;
  bookDemo(input: BookSalesDemoInput): Promise<BookSalesDemoResult>;
}
