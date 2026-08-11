import { z } from "zod";

// Structured facts the web concierge extracts/remembers from a visitor
// conversation. This is the validated boundary between free-text chat and
// the lead record — never trust raw model output past this schema.
export const ConciergeKnownFactsSchema = z.object({
  industry: z.string().optional(),
  country: z.enum(["US", "CA"]).optional(),
  regionOrProvince: z.string().optional(),
  city: z.string().optional(),
  businessName: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  truckCount: z.number().int().positive().optional(),
  teamSize: z.string().optional(),
  missedCallVolume: z.string().optional(),
  primaryProblem: z.string().optional(),
  desiredSolution: z.string().optional(),
  currentCrm: z.string().optional(),
  timeline: z.string().optional(),
});
export type ConciergeKnownFacts = z.infer<typeof ConciergeKnownFactsSchema>;

export const CreateOrUpdateLeadInputSchema = z.object({
  conversationId: z.string(),
  facts: ConciergeKnownFactsSchema,
});

export const CaptureLeadDetailInputSchema = z.object({
  conversationId: z.string(),
  field: z.string(),
  value: z.string(),
});

export const CheckSalesAvailabilityInputSchema = z.object({
  preferredDay: z.string().optional(),
  timezone: z.string().default("America/New_York"),
});

export const BookSalesDemoInputSchema = z.object({
  conversationId: z.string().optional(),
  leadId: z.string().optional(),
  slotIso: z.string(),
  name: z.string().min(1),
  email: z.string().email(),
  company: z.string().optional(),
});

export const CreateCallbackRequestInputSchema = z.object({
  conversationId: z.string().optional(),
  name: z.string().min(1),
  phone: z.string().min(7),
  timezone: z.string().default("America/New_York"),
  preferredTime: z.enum(["now", "today", "tomorrow"]),
  reason: z.string().default("Website callback request"),
});

export const RoiCalculatorInputSchema = z.object({
  missedCallsPerWeek: z.number().min(0).max(500),
  averageJobValue: z.number().min(0).max(100000),
  estimatedBookingRate: z.number().min(0).max(1),
  estimatedCloseRate: z.number().min(0).max(1),
  country: z.enum(["US", "CA"]),
});
export type RoiCalculatorInput = z.infer<typeof RoiCalculatorInputSchema>;

export const ContactFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  company: z.string().optional(),
  email: z.string().email("Enter a valid email"),
  phone: z.string().optional(),
  industry: z.string().optional(),
  message: z.string().min(1, "Message is required"),
  // Set when submitted from a campaign landing page (/lp/[slug]) rather than
  // the generic /contact page — carries attribution through to the lead.
  organizationId: z.string().optional(),
  campaignId: z.string().optional(),
  landingPageId: z.string().optional(),
});
export type ContactFormInput = z.infer<typeof ContactFormSchema>;
