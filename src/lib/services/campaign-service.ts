import { demoStore } from "@/lib/demo-data/store";
import type { Campaign } from "@/lib/types/growth";

export interface CampaignPerformance {
  campaign: Campaign;
  spend: number;
  leads: number;
  qualified: number;
  appointments: number;
  estimatedPipeline: number;
  wonRevenue: number;
  costPerLead?: number;
  costPerAcquisition?: number;
  roas?: number;
}

// Reporting/attribution only — this is deliberately NOT ad spend management.
// A future real AdvertisingProvider (Google Ads / Meta Ads adapters) would
// write into campaign_spend via webhook/import; this function just reads
// whatever spend exists (manual or otherwise) and joins it against leads
// attributed to the campaign.
export function getCampaignPerformance(organizationId: string): CampaignPerformance[] {
  const campaigns = demoStore.campaignsFor(organizationId);
  const leads = demoStore.leadsFor(organizationId);
  const appointments = demoStore.appointmentsFor(organizationId);

  return campaigns.map((campaign) => {
    const spend = demoStore.campaignSpendFor(campaign.id).reduce((sum, s) => sum + s.amount, 0);
    const campaignLeads = leads.filter((l) => l.attribution?.campaignId === campaign.id);
    const qualified = campaignLeads.filter((l) =>
      ["QUALIFIED", "APPOINTMENT_BOOKED", "ESTIMATE_SCHEDULED", "ESTIMATE_SENT", "WON"].includes(l.pipelineStage)
    );
    const wonLeads = campaignLeads.filter((l) => l.pipelineStage === "WON");
    const campaignLeadIds = new Set(campaignLeads.map((l) => l.id));
    const campaignAppointments = appointments.filter((a) => a.leadId && campaignLeadIds.has(a.leadId));

    const estimatedPipeline = campaignLeads
      .filter((l) => l.pipelineStage !== "WON" && l.pipelineStage !== "LOST")
      .reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0);
    const wonRevenue = wonLeads.reduce((sum, l) => sum + (l.actualRevenue ?? l.estimatedValue ?? 0), 0);

    return {
      campaign,
      spend,
      leads: campaignLeads.length,
      qualified: qualified.length,
      appointments: campaignAppointments.length,
      estimatedPipeline,
      wonRevenue,
      costPerLead: campaignLeads.length > 0 && spend > 0 ? spend / campaignLeads.length : undefined,
      costPerAcquisition: wonLeads.length > 0 && spend > 0 ? spend / wonLeads.length : undefined,
      roas: spend > 0 ? wonRevenue / spend : undefined,
    };
  });
}
