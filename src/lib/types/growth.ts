// Client Acquisition OS domain types — campaigns, attribution, landing pages,
// estimates/jobs/revenue, automation engine, reactivation, reviews, referrals.
// Mirrors supabase/migrations/20260901000000_client_acquisition_os.sql the
// same way domain.ts mirrors the original schema. See docs/architecture.md
// for the modeling decisions (why these are separate tables vs. fields added
// directly onto Lead/Appointment in domain.ts).

import type { AcquisitionSource } from "./domain";

export type CampaignChannel =
  | "GOOGLE_ADS"
  | "GOOGLE_LSA"
  | "META_ADS"
  | "ORGANIC"
  | "REFERRAL"
  | "OTHER";

export type CampaignStatus = "draft" | "active" | "paused" | "completed";

export interface Campaign {
  id: string;
  organizationId: string;
  name: string;
  channel: CampaignChannel;
  status: CampaignStatus;
  startDate?: string;
  endDate?: string;
  isDemoMode: boolean;
  createdAt: string;
}

// Schema-only this pass — no store/UI wiring yet. Exists so a future real
// AdvertisingProvider (Google Ads / Meta Ads adapters) has somewhere to write
// ad-group-level data without a schema change.
export interface AdGroup {
  id: string;
  campaignId: string;
  name: string;
  status: CampaignStatus;
}

export interface CampaignSpend {
  id: string;
  organizationId: string;
  campaignId: string;
  spendDate: string;
  amount: number;
  source: "manual" | "import" | "webhook";
}

// Also covers what a separate "marketing_events" table would have held (page
// views, ad clicks, etc) via the `type` discriminator, per the plan's
// decision to avoid a duplicate concept.
export type TouchpointType =
  | "page_view"
  | "ad_click"
  | "form_submit"
  | "call"
  | "sms"
  | "web_chat"
  | "email_open";

export interface AttributionTouchpoint {
  id: string;
  organizationId: string;
  leadId?: string;
  visitorId?: string;
  type: TouchpointType;
  acquisitionSource: AcquisitionSource;
  campaignId?: string;
  landingPageId?: string;
  trackingNumberId?: string;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
    content?: string;
    term?: string;
  };
  gclid?: string;
  fbclid?: string;
  occurredAt: string;
}

export interface TrackingNumber {
  id: string;
  organizationId: string;
  campaignId?: string;
  landingPageId?: string;
  phoneNumber: string;
  label: string;
  acquisitionSource: AcquisitionSource;
  createdAt: string;
}

export interface LandingPageFaq {
  question: string;
  answer: string;
}

export interface LandingPage {
  id: string;
  organizationId: string;
  // Which brand this page represents, when the org operates more than one
  // (see Brand in domain.ts). Drives the web concierge's businessContext so
  // it introduces itself as the right brand, not just the org's own name.
  brandId?: string;
  slug: string;
  title: string;
  serviceId?: string;
  city: string;
  campaignId?: string;
  heroHeadline: string;
  heroSubhead: string;
  offer: string;
  benefits: string[];
  trustPoints: string[];
  serviceAreaCities: string[];
  faqs: LandingPageFaq[];
  // What the web concierge opens with when a visitor lands on this page,
  // instead of the generic "How can NexaCore help?" greeting.
  conciergeOpeningMessage: string;
  phoneCtaNumber?: string;
  bookingCtaEnabled: boolean;
  active: boolean;
  createdAt: string;
}

export type EstimateStatus = "sent" | "viewed" | "accepted" | "expired" | "declined";

export interface Estimate {
  id: string;
  organizationId: string;
  leadId: string;
  jobId?: string;
  appointmentId?: string;
  serviceName: string;
  estimatedValue: number;
  sentAt: string;
  status: EstimateStatus;
  // Days-after-sentAt the follow-up automation checks, e.g. [1, 3, 7, 14].
  followUpCadenceDays: number[];
  lastFollowUpAt?: string;
  nextFollowUpAt?: string;
  createdAt: string;
}

export type JobStatus = "scheduled" | "in_progress" | "completed" | "cancelled";

export interface Job {
  id: string;
  organizationId: string;
  leadId?: string;
  appointmentId?: string;
  customerId?: string;
  serviceId?: string;
  serviceName: string;
  status: JobStatus;
  completedAt?: string;
  estimatedValue?: number;
  // Only ever set manually at job-completion time — never inferred.
  actualRevenue?: number;
  createdAt: string;
}

export type RevenueEventType = "won" | "lost" | "reactivated" | "refund";

export interface RevenueEvent {
  id: string;
  organizationId: string;
  leadId?: string;
  jobId?: string;
  type: RevenueEventType;
  amount: number;
  occurredAt: string;
  note?: string;
}

export type AutomationTrigger =
  | "lead.created"
  | "call.missed"
  | "call.completed"
  | "appointment.booked"
  | "appointment.completed"
  | "estimate.created"
  | "estimate.unanswered"
  | "job.completed"
  | "lead.inactive"
  | "review.requested";

export type AutomationAction =
  | "send_sms"
  | "send_email"
  | "create_task"
  | "schedule_followup"
  | "update_stage"
  | "notify_team"
  | "request_review"
  | "start_reactivation"
  | "call_lead";

export interface AutomationWorkflow {
  id: string;
  organizationId: string;
  key: string;
  name: string;
  trigger: AutomationTrigger;
  // Simple key/value equality predicate matched against the trigger context,
  // e.g. { urgencyLevel: "EMERGENCY" }. Empty object = always matches.
  conditions: Record<string, unknown>;
  actions: AutomationAction[];
  enabled: boolean;
  cooldownMinutes: number;
  maximumRuns?: number;
  createdAt: string;
  updatedAt: string;
}

export type AutomationRunStatus = "success" | "skipped_cooldown" | "skipped_max_runs" | "failed";

export interface AutomationRun {
  id: string;
  organizationId: string;
  workflowId: string;
  leadId?: string;
  jobId?: string;
  triggeredBy: AutomationTrigger;
  status: AutomationRunStatus;
  actionsRun: AutomationAction[];
  occurredAt: string;
}

export type ReactivationCampaignStatus = "draft" | "active" | "completed" | "cancelled";

export interface ReactivationCampaign {
  id: string;
  organizationId: string;
  name: string;
  audienceFilter: Record<string, unknown>;
  offer: string;
  messageTemplate: string;
  channels: ("sms" | "email" | "ai_call")[];
  schedule?: Record<string, unknown>;
  followUpRules?: Record<string, unknown>;
  status: ReactivationCampaignStatus;
  // Marks AI-drafted copy that requires human approval before it can move to
  // "active" — never auto-launched.
  createdBy: "ai_drafted_pending_approval" | "staff";
  createdAt: string;
}

export type ReviewRequestStatus = "sent" | "opened" | "responded" | "declined";

export interface ReviewRequest {
  id: string;
  organizationId: string;
  leadId?: string;
  jobId?: string;
  sentAt: string;
  channel: "sms" | "email";
  status: ReviewRequestStatus;
  ratingReceived?: number;
  feedbackText?: string;
  createdAt: string;
}

export type ReferralStatus = "sent" | "clicked" | "converted";

export interface Referral {
  id: string;
  organizationId: string;
  referringLeadId: string;
  code: string;
  sentVia: "sms" | "email" | "link";
  sentAt: string;
  newLeadId?: string;
  status: ReferralStatus;
  createdAt: string;
}
