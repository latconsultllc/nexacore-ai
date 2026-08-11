import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DataLabel } from "@/components/admin/data-label";
import { NewCampaignForm, AddSpendForm } from "@/components/admin/new-campaign-form";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getCampaignPerformance } from "@/lib/services/campaign-service";
import { formatCurrency } from "@/lib/utils/format";

const CHANNEL_LABEL: Record<string, string> = {
  GOOGLE_ADS: "Google Ads",
  GOOGLE_LSA: "Google LSA",
  META_ADS: "Meta Ads",
  ORGANIC: "Organic",
  REFERRAL: "Referral",
  OTHER: "Other",
};

export default async function CampaignsPage({ searchParams }: PageProps<"/admin/campaigns">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const performance = getCampaignPerformance(orgId);
  const orgSuffix = `?org=${orgId}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
          <p className="text-sm text-muted">{org.name} · attribution &amp; reporting across every acquisition channel</p>
        </div>
        <NewCampaignForm organizationId={orgId} />
      </div>

      {performance.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted">
            No campaigns yet. Create one above to start tracking spend, leads, and pipeline value by source.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-medium">Campaign</th>
                    <th className="px-3 py-3 font-medium">Channel</th>
                    <th className="px-3 py-3 font-medium">Spend</th>
                    <th className="px-3 py-3 font-medium">Leads</th>
                    <th className="px-3 py-3 font-medium">Qualified</th>
                    <th className="px-3 py-3 font-medium">Appointments</th>
                    <th className="px-3 py-3 font-medium">Est. Pipeline</th>
                    <th className="px-3 py-3 font-medium">Won Revenue</th>
                    <th className="px-3 py-3 font-medium">CPL</th>
                    <th className="px-3 py-3 font-medium">CPA</th>
                    <th className="px-3 py-3 font-medium">ROAS</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {performance.map((p) => (
                    <tr key={p.campaign.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-surface-raised/50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/attribution${orgSuffix}&campaignId=${p.campaign.id}`} className="font-medium hover:text-accent">
                          {p.campaign.name}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-muted">{CHANNEL_LABEL[p.campaign.channel]}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-foreground">{formatCurrency(p.spend, org.currency)}</span>
                          <AddSpendForm campaignId={p.campaign.id} />
                        </div>
                      </td>
                      <td className="px-3 py-3 text-muted">{p.leads}</td>
                      <td className="px-3 py-3 text-muted">{p.qualified}</td>
                      <td className="px-3 py-3 text-muted">{p.appointments}</td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-1.5 text-foreground">
                          {formatCurrency(p.estimatedPipeline, org.currency)}
                          <DataLabel kind="estimated" />
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-1.5 text-foreground">
                          {formatCurrency(p.wonRevenue, org.currency)}
                          <DataLabel kind="actual" />
                        </span>
                      </td>
                      <td className="px-3 py-3 text-muted">{p.costPerLead !== undefined ? formatCurrency(p.costPerLead, org.currency) : "—"}</td>
                      <td className="px-3 py-3 text-muted">{p.costPerAcquisition !== undefined ? formatCurrency(p.costPerAcquisition, org.currency) : "—"}</td>
                      <td className="px-3 py-3 text-muted">{p.roas !== undefined ? `${p.roas.toFixed(1)}x` : "—"}</td>
                      <td className="px-3 py-3"><Badge variant={p.campaign.status === "active" ? "success" : "neutral"}>{p.campaign.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
