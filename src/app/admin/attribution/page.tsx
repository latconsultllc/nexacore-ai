import Link from "next/link";
import { Globe, PhoneCall, Handshake, CircleDot, Route } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { buildLeadTimeline } from "@/lib/services/timeline-service";
import { relativeTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const CHANNEL_ICON = { web: Globe, voice: PhoneCall, sales: Handshake, system: CircleDot, attribution: Route } as const;
const CHANNEL_COLOR = {
  web: "text-accent",
  voice: "text-warning",
  sales: "text-success",
  system: "text-muted",
  attribution: "text-hot",
} as const;

// Visual Customer Journey — Google Ad -> Landing Page -> AI Concierge ->
// Phone Call -> Appointment -> Estimate -> Follow-Up -> Won -> Review, all
// pulled from the same buildLeadTimeline() used on the lead detail page
// (now extended to include attribution touchpoints), just surfaced here
// across every attributed lead in one place.
export default async function AttributionPage({ searchParams }: PageProps<"/admin/attribution">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const campaignId = typeof params.campaignId === "string" ? params.campaignId : undefined;
  const campaign = campaignId ? demoStore.getCampaign(campaignId) : undefined;
  const orgSuffix = `?org=${orgId}`;

  const attributedLeads = demoStore
    .leadsFor(orgId)
    .filter((l) => l.acquisitionSource !== "UNKNOWN" || l.attribution)
    .filter((l) => !campaignId || l.attribution?.campaignId === campaignId);
  const leadTimelines = await Promise.all(attributedLeads.map((lead) => buildLeadTimeline(lead)));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Attribution</h1>
        <p className="text-sm text-muted">
          {org.name} · every lead&apos;s journey from first touch to revenue
          {campaign && <> · filtered to <Badge variant="accent">{campaign.name}</Badge></>}
        </p>
        {campaignId && (
          <Link href={`/admin/attribution${orgSuffix}`} className="mt-1 inline-block text-xs text-accent hover:underline">
            Clear campaign filter
          </Link>
        )}
      </div>

      {attributedLeads.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted">
            No attributed leads yet. Once a lead lands on a campaign landing page or clicks a tracked ad, their journey will appear here.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {attributedLeads.map((lead, leadIndex) => {
            const timeline = leadTimelines[leadIndex];
            return (
              <Card key={lead.id}>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle className="text-base font-semibold text-foreground">
                      <Link href={`/admin/leads/${lead.id}${orgSuffix}`} className="hover:text-accent">
                        {[lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead"}
                      </Link>
                    </CardTitle>
                    <p className="text-xs text-muted">{lead.acquisitionSource.replace(/_/g, " ")}</p>
                  </div>
                  <Badge variant="neutral">{lead.pipelineStage.replace(/_/g, " ")}</Badge>
                </CardHeader>
                <CardContent>
                  <ol className="flex flex-wrap items-center gap-x-2 gap-y-3">
                    {timeline.map((item, i) => {
                      const Icon = CHANNEL_ICON[item.channel];
                      return (
                        <li key={i} className="flex items-center gap-2">
                          <div className="flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-raised px-3 py-1.5">
                            <Icon className={cn("h-3.5 w-3.5", CHANNEL_COLOR[item.channel])} />
                            <span className="text-xs font-medium text-foreground">{item.label}</span>
                            <span className="text-[11px] text-muted">{relativeTime(item.occurredAt)}</span>
                          </div>
                          {i < timeline.length - 1 && <span className="text-muted">→</span>}
                        </li>
                      );
                    })}
                  </ol>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
