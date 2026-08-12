// Core domain types shared across the app. These mirror the Supabase schema
// (see supabase/migrations) but are hand-maintained TS types so the app can
// run entirely on the in-memory demo data store with zero external services.

export type Country = "US" | "CA";

export type LeadTemperature = "HOT" | "WARM" | "COLD" | "UNKNOWN";

export type LeadSource =
  | "AI_WEB_CONCIERGE"
  | "VOICE_RECEPTIONIST"
  | "CONTACT_FORM"
  | "DEMO_BOOKING"
  | "CALLBACK"
  | "MANUAL";

// Renamed from LeadStatus as part of the Client Acquisition OS repositioning —
// this now represents the lead's position in the acquisition pipeline, not
// just a status. Old -> new mapping: NEW->NEW, QUALIFIED->QUALIFIED,
// APPOINTMENT_BOOKED->APPOINTMENT_BOOKED, NEEDS_FOLLOW_UP->FOLLOW_UP,
// CLOSED_WON->WON, CLOSED_LOST->LOST. CONTACTED/ESTIMATE_SCHEDULED/
// ESTIMATE_SENT/REACTIVATION are new stages.
export type PipelineStage =
  | "NEW"
  | "CONTACTED"
  | "QUALIFIED"
  | "APPOINTMENT_BOOKED"
  | "ESTIMATE_SCHEDULED"
  | "ESTIMATE_SENT"
  | "FOLLOW_UP"
  | "WON"
  | "LOST"
  | "REACTIVATION";

// Ordered for pipeline-board rendering — index order is display order.
export const PIPELINE_STAGES: { value: PipelineStage; label: string }[] = [
  { value: "NEW", label: "New Lead" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "QUALIFIED", label: "Qualified" },
  { value: "APPOINTMENT_BOOKED", label: "Appointment Booked" },
  { value: "ESTIMATE_SCHEDULED", label: "Estimate Scheduled" },
  { value: "ESTIMATE_SENT", label: "Estimate Sent" },
  { value: "FOLLOW_UP", label: "Follow-Up" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost" },
  { value: "REACTIVATION", label: "Reactivation" },
];

// Traffic/marketing origin — a different axis than LeadSource (which is the
// *capture channel*: web concierge, voice, contact form, etc). A lead can be
// source=AI_WEB_CONCIERGE (how it was captured) and acquisitionSource=
// GOOGLE_ADS (where the traffic came from) at the same time.
export type AcquisitionSource =
  | "GOOGLE_ADS"
  | "GOOGLE_LSA"
  | "GOOGLE_BUSINESS_PROFILE"
  | "GOOGLE_ORGANIC"
  | "META_ADS"
  | "FACEBOOK"
  | "INSTAGRAM"
  | "DIRECT"
  | "REFERRAL"
  | "WEBSITE"
  | "AI_CHAT"
  | "PHONE"
  | "SMS"
  | "EMAIL"
  | "MANUAL"
  | "UNKNOWN";

export type UrgencyLevel = "LOW" | "NORMAL" | "HIGH" | "EMERGENCY";

export type CallDisposition =
  | "APPOINTMENT_BOOKED"
  | "LEAD_CAPTURED"
  | "TRANSFERRED"
  | "MESSAGE_TAKEN"
  | "FAQ_RESOLVED"
  | "EXISTING_CUSTOMER"
  | "OUTSIDE_SERVICE_AREA"
  | "SPAM"
  | "NO_RESPONSE"
  | "CALLBACK_REQUIRED"
  | "EMERGENCY_ESCALATED"
  | "OTHER";

export type CallStatus =
  | "IN_PROGRESS"
  | "COMPLETED"
  | "MISSED"
  | "VOICEMAIL"
  | "FAILED";

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

export type AppointmentSource =
  | "AI Receptionist"
  | "Staff"
  | "Website"
  | "Import";

export type PricingType = "fixed_price" | "starting_price" | "call_for_quote";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry: string;
  country: Country;
  currency: "USD" | "CAD";
  timezone: string;
  website: string;
  mainPhone: string;
  supportEmail: string;
  logoUrl?: string;
  status: "active" | "trial" | "paused";
  averageJobValue: number;
  estimatedCloseRate: number;
  city: string;
  region: string; // state or province
  demoUsPhone?: string;
  demoCaPhone?: string;
  // True for sales-demo tenants (seeded, resettable via /api/admin/reset-demo)
  // as opposed to a real customer's own workspace. Defaults to false when
  // absent so newly-provisioned real customer orgs never need to set it.
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

// A secondary customer-facing brand operated under one Organization (e.g.
// Siesie Cleaning Services' sibling exterior-cleaning brand, PyraClean
// Services). Not every org has brands beyond its own name/mainPhone — this
// exists so leads/calls/appointments/web conversations can optionally be
// tagged with which brand actually captured them, resolved by matching the
// inbound phone number (see findOrgByNumber in the Telnyx call webhook).
export interface Brand {
  id: string;
  organizationId: string;
  key: string; // stable code-level identifier, e.g. "siesie" | "pyraclean"
  name: string;
  isPrimary: boolean;
  phoneE164?: string;
  website?: string;
  supportEmail?: string;
  createdAt: string;
}

export interface Service {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  durationMinutes: number;
  isEmergencyService: boolean;
  bookingEnabled: boolean;
  pricingType: PricingType;
  priceValue?: number;
  active: boolean;
}

export interface ServiceArea {
  id: string;
  organizationId: string;
  city: string;
  region: string;
  postalPrefixes: string[];
  // False for "expanding into" areas that shouldn't be quoted as guaranteed
  // coverage — see check_service_area in app/api/telnyx/tools/route.ts.
  // Defaults true so existing seeded areas keep their current behavior.
  confirmed?: boolean;
}

export interface BusinessHoursDay {
  day: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
  open?: string; // "08:00"
  close?: string; // "18:00"
  closed: boolean;
}

export interface Customer {
  id: string;
  organizationId: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  serviceAddress?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country: Country;
  isExistingCustomer: boolean;
  smsConsent: boolean;
  createdAt: string;
}

export interface LeadTimelineEvent {
  id: string;
  leadId: string;
  type:
    | "session_started"
    | "page_visited"
    | "message"
    | "fact_captured"
    | "intent_identified"
    | "voice_demo_requested"
    | "voice_demo_started"
    | "voice_demo_completed"
    | "human_requested"
    | "callback_requested"
    | "appointment_booked"
    | "walkthrough_availability_checked"
    | "walkthrough_booked"
    | "note"
    | "sms_sent"
    | "email_sent"
    | "automation_triggered"
    | "stage_changed"
    | "review_requested"
    | "review_received"
    | "referral_sent"
    | "reactivation_sent"
    | "missed_call_recovered"
    | "estimate_sent"
    | "estimate_followed_up"
    | "job_completed"
    | "next_best_action_suggested"
    | "campaign_attributed";
  label: string;
  detail?: string;
  occurredAt: string;
}

export interface Lead {
  id: string;
  organizationId: string;
  // Which brand under the org captured this lead, when the org operates
  // more than one (see Brand). Undefined = the org's own primary brand.
  brandId?: string;
  firstName?: string;
  lastName?: string;
  businessName?: string;
  email?: string;
  phone?: string;
  country?: Country;
  regionOrProvince?: string;
  city?: string;
  website?: string;
  industry?: string;
  numberOfLocations?: number;
  teamSize?: string;
  truckCount?: number;
  approximateCallVolume?: string;
  missedCallVolume?: string;
  currentAnsweringMethod?: string;
  currentCrm?: string;
  primaryProblem?: string;
  desiredSolution?: string;
  timeline?: string;
  notes?: string;
  source: LeadSource;
  pipelineStage: PipelineStage;
  acquisitionSource: AcquisitionSource;
  temperature: LeadTemperature;
  qualificationScore: number;
  qualificationReasons: string[];
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
    content?: string;
    term?: string;
  };
  landingPage?: string;
  referrer?: string;
  aiSummary?: string;
  recommendedDemoFocus?: string;
  webConversationId?: string;
  voiceCallIds: string[];
  appointmentIds: string[];
  walkthroughId?: string;
  timeline_events: LeadTimelineEvent[];
  // Revenue attribution — estimatedValue is always demo-computed (see
  // opportunity-service.ts); actualRevenue is ONLY ever populated manually or
  // via a real CRM/field-service integration, never inferred from
  // estimatedValue. The UI must always distinguish the two (see DataLabel).
  estimatedValue?: number;
  actualRevenue?: number;
  wonAt?: string;
  lostAt?: string;
  lostReason?: string;
  referralSourceLeadId?: string;
  // Speed-to-lead timestamps.
  leadReceivedAt?: string;
  firstAiResponseAt?: string;
  firstHumanResponseAt?: string;
  appointmentBookedAt?: string;
  attribution?: {
    gclid?: string;
    fbclid?: string;
    phoneTrackingNumberId?: string;
    campaignId?: string;
    landingPageId?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface TranscriptTurn {
  speaker: "caller" | "assistant" | "system";
  text: string;
  timestamp: string;
}

export interface CallAnalysis {
  summary: string;
  callerIntent: string;
  requestedService: string;
  urgency: UrgencyLevel;
  leadTemperature: LeadTemperature;
  qualificationScore: number;
  sentiment: "positive" | "neutral" | "negative";
  appointmentBooked: boolean;
  transferOccurred: boolean;
  followUpRequired: boolean;
  nextAction: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  serviceAddress?: string;
}

export interface Call {
  id: string;
  organizationId: string;
  brandId?: string;
  provider: "telnyx" | "mock";
  providerCallId: string;
  direction: "inbound" | "outbound";
  fromNumber: string;
  toNumber: string;
  callerName?: string;
  startedAt: string;
  answeredAt?: string;
  endedAt?: string;
  durationSeconds: number;
  status: CallStatus;
  disposition: CallDisposition;
  urgencyLevel: UrgencyLevel;
  leadTemperature: LeadTemperature;
  qualificationScore: number;
  appointmentBooked: boolean;
  appointmentId?: string;
  transferred: boolean;
  transferDestination?: string;
  afterHours: boolean;
  recordingUrl?: string;
  transcript: TranscriptTurn[];
  analysis?: CallAnalysis;
  leadId?: string;
  customerId?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  organizationId: string;
  brandId?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  leadId?: string;
  serviceId: string;
  serviceName: string;
  appointmentType?: "service_call" | "estimate" | "installation" | "follow_up";
  startAt: string;
  endAt: string;
  timezone: string;
  status: AppointmentStatus;
  source: AppointmentSource;
  notes?: string;
  createdAt: string;
}

export interface WebMessage {
  id: string;
  conversationId: string;
  role: "visitor" | "assistant" | "system";
  content: string;
  toolName?: string;
  createdAt: string;
}

export type WebConversationStatus =
  | "ANONYMOUS"
  | "IDENTIFIED"
  | "QUALIFIED"
  | "DEMO_BOOKED"
  | "CALLBACK_REQUESTED"
  | "CLOSED";

export interface WebConversation {
  id: string;
  organizationId: string;
  brandId?: string;
  anonymousVisitorId: string;
  leadId?: string;
  status: WebConversationStatus;
  startedAt: string;
  endedAt?: string;
  summary?: string;
  intent?: string;
  leadScore: number;
  lastMessageAt: string;
  landingPage?: string;
  utm?: Lead["utm"];
  messages: WebMessage[];
  knownFacts?: Record<string, unknown>;
}

export interface ConversationHandoff {
  id: string;
  organizationId: string;
  leadId?: string;
  fromChannel: "web" | "voice" | "human";
  toChannel: "web" | "voice" | "human";
  contextSummary: string;
  handoffToken: string;
  createdAt: string;
  claimedAt?: string;
}

export interface CallbackRequest {
  id: string;
  organizationId: string;
  leadId?: string;
  name: string;
  phone: string;
  timezone: string;
  preferredTime: "now" | "today" | "tomorrow";
  reason: string;
  status: "pending" | "scheduled" | "completed" | "cancelled";
  createdAt: string;
}

export interface SalesWalkthrough {
  id: string;
  leadId?: string;
  name: string;
  email: string;
  company?: string;
  startAt: string;
  endAt: string;
  timezone: string;
  status: "scheduled" | "completed" | "cancelled";
  provider: "calcom" | "mock";
  createdAt: string;
}

export interface DemoSession {
  id: string;
  visitorSessionId: string;
  leadId?: string;
  industry: string;
  scenario: string;
  voiceCallId?: string;
  webConversationId?: string;
  startedAt: string;
  completedAt?: string;
  outcome?: string;
  walkthroughBooked: boolean;
}

export interface KnowledgeEntry {
  id: string;
  organizationId: string;
  category:
    | "Company"
    | "Services"
    | "Pricing Guidance"
    | "Policies"
    | "Service Area"
    | "Financing"
    | "Warranty"
    | "Maintenance"
    | "Emergency Service"
    | "Scheduling"
    | "FAQ"
    | "Integrations"
    | "Sales";
  visibility: "PUBLIC" | "AGENT_INTERNAL" | "ADMIN_ONLY";
  question: string;
  answer: string;
}
