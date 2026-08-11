import { demoStore } from "@/lib/demo-data/store";
import { AnthropicLLMProvider } from "@/lib/providers/llm/anthropic-llm-provider";
import { isLlmConfigured } from "@/lib/providers/llm/config";
import { MockLLMProvider } from "@/lib/providers/llm/mock-llm-provider";
import type { LLMProvider } from "@/lib/providers/llm/types";
import type { GrowthQueryOutput } from "@/lib/providers/llm/growth-assistant-types";
import { getPipelineSummary, getSourceValueBreakdown, getCampaignValueBreakdown } from "@/lib/services/opportunity-service";
import { getCampaignPerformance } from "@/lib/services/campaign-service";
import { getLostRevenueIntelligence } from "@/lib/services/revenue-intelligence-service";
import { getSpeedToLeadMetrics } from "@/lib/services/analytics-service";

// Same real/mock selection convention as the customer-facing concierge (see
// concierge-service.ts) — reused rather than inventing a new mechanism.
const growthLlmProvider: LLMProvider = isLlmConfigured()
  ? new AnthropicLLMProvider()
  : new MockLLMProvider();

// Assembles ONLY real, already-computed aggregates — nothing here is
// invented, and nothing free-text goes in except labels. This is the object
// the LLM is told is "the ONLY data you may reference."
export function buildGrowthContext(organizationId: string): Record<string, unknown> {
  const pipeline = getPipelineSummary(organizationId);
  const bySource = getSourceValueBreakdown(organizationId);
  const byCampaign = getCampaignValueBreakdown(organizationId);
  const campaigns = getCampaignPerformance(organizationId);
  const lost = getLostRevenueIntelligence(organizationId);
  const speedToLead = getSpeedToLeadMetrics(organizationId);

  const bestSource = bySource.filter((s) => s.count > 0).sort((a, b) => b.value - a.value)[0];
  const googleAds = campaigns.find((c) => c.campaign.channel === "GOOGLE_ADS");

  return {
    pipelineByStage: Object.fromEntries(pipeline.map((p) => [p.stage, { count: p.count, value: p.value }])),
    leadsBySource: Object.fromEntries(bySource.map((s) => [s.key, { count: s.count, value: s.value }])),
    leadsByCampaign: Object.fromEntries(byCampaign.map((c) => [c.key, { count: c.count, value: c.value }])),
    campaignPerformance: campaigns.map((c) => ({
      name: c.campaign.name,
      channel: c.campaign.channel,
      spend: c.spend,
      leads: c.leads,
      qualified: c.qualified,
      wonRevenue: c.wonRevenue,
      roas: c.roas,
    })),
    bestAcquisitionSource: bestSource?.key,
    googleAdsPipelineValue: googleAds?.estimatedPipeline,
    unfollowedEstimatesCount: lost.unfollowedEstimatesCount,
    unfollowedEstimatesValue: lost.unfollowedEstimatesValue,
    staleLeadsCount: lost.neverBookedCount,
    staleLeadsValue: lost.neverBookedValue,
    unrecoveredMissedCallsCount: lost.unrecoveredMissedCallsCount,
    averageAiResponseSeconds: speedToLead.averageAiResponseSeconds,
  };
}

export async function askGrowthAssistant(organizationId: string, question: string): Promise<GrowthQueryOutput> {
  if (!demoStore.getOrganization(organizationId)) {
    return { answer: "Unknown organization.", citedNumbers: {} };
  }
  const context = buildGrowthContext(organizationId);
  return growthLlmProvider.runGrowthQuery({ organizationId, question, context });
}
