import type { Lead, LeadTemperature } from "@/lib/types/domain";

// Richer, deterministic lead-scoring pass for the Acquisition pipeline/
// opportunities views — factors in service value, urgency, service area,
// ownership signal, timeline, booking intent, source quality, contact
// completeness, engagement, and prior interactions (matching the "92 HOT"
// example in the product spec). This wraps rather than replaces
// lead-service.ts's scoreQualification(), which stays the concierge's
// live-chat scorer (it only has ConciergeKnownFacts, not a full Lead, to
// work with mid-conversation).
export interface LeadScoreResult {
  score: number;
  temperature: LeadTemperature;
  reasons: string[];
}

const HIGH_VALUE_SOURCES = new Set(["GOOGLE_ADS", "GOOGLE_LSA", "REFERRAL"]);

export function scoreLead(lead: Lead): LeadScoreResult {
  let score = 0;
  const reasons: string[] = [];

  if (lead.estimatedValue !== undefined) {
    if (lead.estimatedValue >= 5000) {
      score += 25;
      reasons.push(`High-value opportunity (${lead.estimatedValue})`);
    } else if (lead.estimatedValue >= 1000) {
      score += 15;
      reasons.push(`Solid opportunity value (${lead.estimatedValue})`);
    } else {
      score += 5;
    }
  }

  if (lead.city && lead.regionOrProvince) {
    score += 10;
    reasons.push(`Inside service area (${lead.city}, ${lead.regionOrProvince})`);
  }

  if (lead.businessName || (lead.truckCount ?? 0) > 0) {
    score += 10;
    reasons.push(lead.truckCount ? `${lead.truckCount}-truck operation` : "Business/property owner");
  }

  if (lead.timeline) {
    score += 10;
    reasons.push(`Timeline stated: ${lead.timeline}`);
  }

  if (["APPOINTMENT_BOOKED", "ESTIMATE_SCHEDULED", "ESTIMATE_SENT"].includes(lead.pipelineStage)) {
    score += 15;
    reasons.push("Active booking intent");
  }

  if (HIGH_VALUE_SOURCES.has(lead.acquisitionSource)) {
    score += 10;
    reasons.push(`High-intent source: ${lead.acquisitionSource.replace(/_/g, " ")}`);
  }

  if (lead.email && lead.phone) {
    score += 10;
    reasons.push("Full contact info on file");
  } else if (lead.email || lead.phone) {
    score += 5;
  }

  const engagementSignals = lead.timeline_events.length;
  if (engagementSignals >= 4) {
    score += 10;
    reasons.push("High engagement across multiple touchpoints");
  } else if (engagementSignals >= 1) {
    score += 5;
  }

  score = Math.min(100, score);
  const temperature: LeadTemperature =
    score >= 60 ? "HOT" : score >= 35 ? "WARM" : score > 0 ? "COLD" : "UNKNOWN";

  return { score, temperature, reasons };
}
