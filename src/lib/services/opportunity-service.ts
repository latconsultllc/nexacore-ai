import { demoStore } from "@/lib/demo-data/store";
import type { Lead, Service } from "@/lib/types/domain";

// Per-service opportunity values, matching the illustrative figures in the
// product spec (AC Repair ~$650, HVAC Replacement ~$9,500, Water Heater
// ~$1,800, etc). Keyed by service NAME (not id) since the two demo orgs
// don't share service ids. Used only to estimate pipeline/source/campaign
// value — never presented as booked revenue (see DataLabel).
const SERVICE_OPPORTUNITY_VALUES: Record<string, number> = {
  // US — HVAC
  "AC Repair": 650,
  "AC Installation": 9500,
  "Heating Repair": 650,
  "Furnace Installation": 5200,
  "Heat Pump Service": 750,
  Maintenance: 89,
  "Emergency HVAC": 900,
  "Indoor Air Quality": 1200,
  "Thermostat Service": 250,
  // CA — Plumbing
  "Leak Repair": 400,
  "Drain Cleaning": 250,
  "Water Heater": 1800,
  "Emergency Plumbing": 1200,
  "Fixture Installation": 300,
  "Sewer Issues": 3500,
  "Pipe Repair": 700,
};

export function opportunityValueForService(serviceName: string): number | undefined {
  return SERVICE_OPPORTUNITY_VALUES[serviceName];
}

// Best-effort estimate for a lead: match its stated primaryProblem/industry
// against known service names first, then fall back to the organization's
// average job value. Demo-computed — always surfaced with DataLabel
// kind="estimated", never treated as actual revenue.
export function estimateOpportunityValue(lead: Lead, service?: Service): number {
  if (service) {
    const byService = opportunityValueForService(service.name);
    if (byService !== undefined) return byService;
  }
  if (lead.primaryProblem) {
    const match = Object.keys(SERVICE_OPPORTUNITY_VALUES).find((name) =>
      lead.primaryProblem!.toLowerCase().includes(name.toLowerCase())
    );
    if (match) return SERVICE_OPPORTUNITY_VALUES[match];
  }
  const org = demoStore.getOrganization(lead.organizationId);
  return org?.averageJobValue ?? 0;
}

export interface PipelineSummaryEntry {
  stage: string;
  count: number;
  value: number;
}

export function getPipelineSummary(organizationId: string): PipelineSummaryEntry[] {
  const leads = demoStore.leadsFor(organizationId);
  const byStage = new Map<string, PipelineSummaryEntry>();
  for (const lead of leads) {
    const entry = byStage.get(lead.pipelineStage) ?? { stage: lead.pipelineStage, count: 0, value: 0 };
    entry.count += 1;
    entry.value += lead.estimatedValue ?? 0;
    byStage.set(lead.pipelineStage, entry);
  }
  return Array.from(byStage.values());
}

export interface ValueBreakdownEntry {
  key: string;
  count: number;
  value: number;
}

export function getSourceValueBreakdown(organizationId: string): ValueBreakdownEntry[] {
  const leads = demoStore.leadsFor(organizationId);
  const byMap = new Map<string, ValueBreakdownEntry>();
  for (const lead of leads) {
    const entry = byMap.get(lead.acquisitionSource) ?? { key: lead.acquisitionSource, count: 0, value: 0 };
    entry.count += 1;
    entry.value += lead.estimatedValue ?? 0;
    byMap.set(lead.acquisitionSource, entry);
  }
  return Array.from(byMap.values()).sort((a, b) => b.value - a.value);
}

export function getCampaignValueBreakdown(organizationId: string): ValueBreakdownEntry[] {
  const leads = demoStore.leadsFor(organizationId);
  const campaigns = demoStore.campaignsFor(organizationId);
  const byMap = new Map<string, ValueBreakdownEntry>();
  for (const campaign of campaigns) {
    byMap.set(campaign.id, { key: campaign.name, count: 0, value: 0 });
  }
  for (const lead of leads) {
    const campaignId = lead.attribution?.campaignId;
    if (!campaignId) continue;
    const campaign = campaigns.find((c) => c.id === campaignId);
    if (!campaign) continue;
    const entry = byMap.get(campaignId)!;
    entry.count += 1;
    entry.value += lead.estimatedValue ?? 0;
  }
  return Array.from(byMap.values());
}

// "Opportunities You May Be Losing" — leads sitting in NEW/CONTACTED/
// FOLLOW_UP with no forward movement, weighted by their estimated value.
export function getLostOpportunityValue(organizationId: string): { count: number; value: number } {
  const stuckStages = new Set(["NEW", "CONTACTED", "FOLLOW_UP"]);
  const leads = demoStore
    .leadsFor(organizationId)
    .filter((l) => stuckStages.has(l.pipelineStage));
  return {
    count: leads.length,
    value: leads.reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0),
  };
}
