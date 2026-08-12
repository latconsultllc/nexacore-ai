import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Globe, PhoneCall, Handshake, CircleDot, Route } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataLabel } from "@/components/admin/data-label";
import { LeadStageSelect } from "@/components/admin/lead-stage-select";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getOrgLead } from "@/lib/services/org-data-service";
import { buildLeadTimeline } from "@/lib/services/timeline-service";
import { getNextBestAction } from "@/lib/services/next-best-action-service";
import { relativeTime, formatCurrency } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const CHANNEL_ICON = { web: Globe, voice: PhoneCall, sales: Handshake, system: CircleDot, attribution: Route } as const;
const CHANNEL_COLOR = {
  web: "text-accent",
  voice: "text-warning",
  sales: "text-success",
  system: "text-muted",
  attribution: "text-hot",
} as const;

export default async function LeadDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/leads/[id]">) {
  const { id } = await params;
  const search = await searchParams;
  const orgId = await resolveOrgId(search.org);
  const lead = await getOrgLead(orgId, id);
  if (!lead || lead.organizationId !== orgId) notFound();

  const timeline = await buildLeadTimeline(lead);
  const fullName = [lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead";
  const org = demoStore.getOrganization(orgId)!;
  const campaign = lead.attribution?.campaignId ? demoStore.getCampaign(lead.attribution.campaignId) : undefined;
  const landingPage = lead.attribution?.landingPageId
    ? demoStore.landingPages.find((p) => p.id === lead.attribution?.landingPageId)
    : undefined;
  const nextBestAction = getNextBestAction(lead);

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/admin/leads?org=${orgId}`} className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to leads
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{fullName}</h1>
          <p className="text-sm text-muted">{lead.businessName ?? "No business name captured"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={lead.temperature === "HOT" ? "hot" : lead.temperature === "WARM" ? "warning" : "neutral"}>
            {lead.temperature}
          </Badge>
          <Badge variant="accent">Score {lead.qualificationScore}</Badge>
          <LeadStageSelect leadId={lead.id} currentStage={lead.pipelineStage} />
        </div>
      </div>

      <Card className="border-accent/30 bg-accent-soft/30">
        <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted">Next Best Action</div>
            <div className="text-sm font-medium text-foreground">{nextBestAction.action}</div>
          </div>
          <div className="text-xs text-muted">{nextBestAction.reason}</div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Unified Timeline</CardTitle></CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-5">
                {timeline.map((item, i) => {
                  const Icon = CHANNEL_ICON[item.channel];
                  return (
                    <li key={i} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-raised", CHANNEL_COLOR[item.channel])}>
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        {i < timeline.length - 1 && <span className="mt-1 w-px flex-1 bg-border-subtle" />}
                      </div>
                      <div className="pb-1">
                        <div className="text-xs text-muted">{relativeTime(item.occurredAt)}</div>
                        <div className="text-sm font-medium text-foreground">{item.label}</div>
                        {item.detail && <p className="mt-0.5 text-sm text-muted">{item.detail}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Attribution</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-2.5 text-sm">
              <SummaryRow label="Acquisition Source" value={lead.acquisitionSource.replace(/_/g, " ")} />
              <SummaryRow label="Campaign" value={campaign?.name} />
              <SummaryRow label="Landing Page" value={landingPage?.title} />
              <SummaryRow label="Landing Page URL" value={lead.landingPage} />
              <SummaryRow label="Google Click ID" value={lead.attribution?.gclid} />
              <SummaryRow label="Meta Click ID" value={lead.attribution?.fbclid} />
              <SummaryRow label="Referrer" value={lead.referrer} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Revenue</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Estimated Value</span>
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  {lead.estimatedValue !== undefined ? formatCurrency(lead.estimatedValue, org.currency) : "—"}
                  <DataLabel kind="estimated" />
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Actual Revenue</span>
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  {lead.actualRevenue !== undefined ? formatCurrency(lead.actualRevenue, org.currency) : "—"}
                  <DataLabel kind="actual" />
                </span>
              </div>
              {lead.lostReason && <SummaryRow label="Lost Reason" value={lead.lostReason} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Sales Handoff Summary</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-2.5 text-sm">
              <SummaryRow label="Company" value={lead.businessName} />
              <SummaryRow label="Contact" value={[lead.email, lead.phone].filter(Boolean).join(" · ")} />
              <SummaryRow label="Industry" value={lead.industry} />
              <SummaryRow label="Country" value={lead.country} />
              <SummaryRow label="Location" value={[lead.city, lead.regionOrProvince].filter(Boolean).join(", ")} />
              <SummaryRow label="Truck Count" value={lead.truckCount?.toString()} />
              <SummaryRow label="Missed Calls" value={lead.missedCallVolume} />
              <SummaryRow label="Primary Problem" value={lead.primaryProblem} />
              {lead.qualificationReasons.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted">Qualification Reasons</div>
                  <ul className="mt-1 list-inside list-disc text-foreground">
                    {lead.qualificationReasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              {lead.aiSummary && (
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted">AI Summary</div>
                  <p className="mt-1 text-foreground">{lead.aiSummary}</p>
                </div>
              )}
              {lead.recommendedDemoFocus && (
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted">Recommended Demo Focus</div>
                  <p className="mt-1 text-foreground">{lead.recommendedDemoFocus}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4 border-b border-border-subtle/60 pb-2 last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  );
}
