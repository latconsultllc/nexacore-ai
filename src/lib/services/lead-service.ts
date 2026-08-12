import { demoStore, newId } from "@/lib/demo-data/store";
import { syncLead } from "@/lib/services/supabase-sync";
import { estimateOpportunityValue } from "@/lib/services/opportunity-service";
import type { ConciergeKnownFacts } from "@/lib/schemas/concierge";
import type { AcquisitionSource, Lead, LeadSource, LeadTemperature } from "@/lib/types/domain";

// Deterministic qualification scoring — never let the LLM invent this.
export function scoreQualification(facts: ConciergeKnownFacts): {
  score: number;
  temperature: LeadTemperature;
  reasons: string[];
} {
  let score = 0;
  const reasons: string[] = [];

  if (facts.industry) {
    score += 20;
    reasons.push(`Service fit: ${facts.industry}`);
  }
  if (facts.country && facts.regionOrProvince) {
    score += 10;
    reasons.push(`Location confirmed: ${facts.regionOrProvince}, ${facts.country}`);
  }
  if (facts.truckCount || facts.teamSize) {
    score += 15;
    reasons.push(
      facts.truckCount ? `${facts.truckCount}-truck operation` : `Team size: ${facts.teamSize}`
    );
  }
  if (facts.missedCallVolume) {
    score += 20;
    reasons.push(`Missed calls: ${facts.missedCallVolume}`);
  }
  if (facts.primaryProblem) {
    score += 10;
    reasons.push(`Primary problem identified`);
  }
  if (facts.email || facts.phone) {
    score += 15;
    reasons.push("Contact information provided");
  }
  if (facts.businessName) {
    score += 10;
    reasons.push("Business identified");
  }

  score = Math.min(100, score);
  const temperature: LeadTemperature =
    score >= 60 ? "HOT" : score >= 35 ? "WARM" : score > 0 ? "COLD" : "UNKNOWN";

  return { score, temperature, reasons };
}

export function createOrUpdateLeadFromFacts(params: {
  organizationId: string;
  existingLeadId?: string;
  facts: ConciergeKnownFacts;
  source: LeadSource;
  webConversationId?: string;
  landingPage?: string;
  campaignId?: string;
  landingPageId?: string;
  acquisitionSource?: AcquisitionSource;
  brandId?: string;
}): Lead {
  const { score, temperature, reasons } = scoreQualification(params.facts);
  const now = new Date().toISOString();

  const existing = params.existingLeadId ? demoStore.getLead(params.existingLeadId) : undefined;

  // Demo-simplification default (documented, same posture as guessOrgId in
  // concierge-service.ts): a landing page implies the visitor arrived via a
  // web page, otherwise assume they're mid-conversation with the AI chat.
  const defaultAcquisitionSource: AcquisitionSource = params.landingPage ? "WEBSITE" : "AI_CHAT";
  const acquisitionSource = params.acquisitionSource ?? defaultAcquisitionSource;

  const lead: Lead = existing
    ? {
        ...existing,
        brandId: params.brandId ?? existing.brandId,
        firstName: params.facts.firstName ?? existing.firstName,
        lastName: params.facts.lastName ?? existing.lastName,
        businessName: params.facts.businessName ?? existing.businessName,
        email: params.facts.email ?? existing.email,
        phone: params.facts.phone ?? existing.phone,
        country: params.facts.country ?? existing.country,
        regionOrProvince: params.facts.regionOrProvince ?? existing.regionOrProvince,
        city: params.facts.city ?? existing.city,
        industry: params.facts.industry ?? existing.industry,
        truckCount: params.facts.truckCount ?? existing.truckCount,
        teamSize: params.facts.teamSize ?? existing.teamSize,
        missedCallVolume: params.facts.missedCallVolume ?? existing.missedCallVolume,
        primaryProblem: params.facts.primaryProblem ?? existing.primaryProblem,
        currentCrm: params.facts.currentCrm ?? existing.currentCrm,
        qualificationScore: Math.max(score, existing.qualificationScore),
        temperature,
        qualificationReasons: reasons,
        webConversationId: params.webConversationId ?? existing.webConversationId,
        attribution: params.campaignId || params.landingPageId
          ? { ...existing.attribution, campaignId: params.campaignId ?? existing.attribution?.campaignId, landingPageId: params.landingPageId ?? existing.attribution?.landingPageId }
          : existing.attribution,
        updatedAt: now,
      }
    : {
        id: newId(),
        organizationId: params.organizationId,
        brandId: params.brandId,
        firstName: params.facts.firstName,
        lastName: params.facts.lastName,
        businessName: params.facts.businessName,
        email: params.facts.email,
        phone: params.facts.phone,
        country: params.facts.country,
        regionOrProvince: params.facts.regionOrProvince,
        city: params.facts.city,
        industry: params.facts.industry,
        truckCount: params.facts.truckCount,
        teamSize: params.facts.teamSize,
        missedCallVolume: params.facts.missedCallVolume,
        primaryProblem: params.facts.primaryProblem,
        currentCrm: params.facts.currentCrm,
        source: params.source,
        pipelineStage: "NEW",
        acquisitionSource,
        temperature,
        qualificationScore: score,
        qualificationReasons: reasons,
        webConversationId: params.webConversationId,
        landingPage: params.landingPage,
        leadReceivedAt: now,
        firstAiResponseAt: now,
        attribution: params.campaignId || params.landingPageId
          ? { campaignId: params.campaignId, landingPageId: params.landingPageId }
          : undefined,
        voiceCallIds: [],
        appointmentIds: [],
        timeline_events: [],
        createdAt: now,
        updatedAt: now,
      };

  // Demo-computed opportunity value — always an estimate (see DataLabel),
  // never presented as booked revenue. Matches primaryProblem/industry
  // against known service names, falling back to the org's average job
  // value. Only set once so a later, more specific Estimate record (see
  // /api/admin/estimates) is what actually moves the number after that.
  if (lead.estimatedValue === undefined) {
    lead.estimatedValue = estimateOpportunityValue(lead);
  }

  const saved = demoStore.upsertLead(lead);
  void syncLead(saved);
  return saved;
}
