import { NextResponse } from "next/server";
import { demoStore, newId } from "@/lib/demo-data/store";
import { ORG_US_ID } from "@/lib/demo-data/seed";
import { ContactFormSchema } from "@/lib/schemas/concierge";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { syncLead } from "@/lib/services/supabase-sync";
import { estimateOpportunityValue } from "@/lib/services/opportunity-service";
import { dispatchTrigger } from "@/lib/services/automation-engine";

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ContactFormSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }

  const forwardedFor = request.headers.get("x-forwarded-for") ?? "anonymous";
  const rate = checkRateLimit(`contact:${forwardedFor}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please slow down." }, { status: 429 });
  }

  const { name, company, email, phone, industry, message, organizationId, campaignId, landingPageId } = parsed.data;
  const [firstName, ...rest] = name.trim().split(/\s+/);
  const now = new Date().toISOString();
  const resolvedOrgId = organizationId && demoStore.getOrganization(organizationId) ? organizationId : ORG_US_ID;
  const campaign = campaignId ? demoStore.getCampaign(campaignId) : undefined;

  const lead = demoStore.upsertLead({
    id: newId(),
    organizationId: resolvedOrgId,
    firstName,
    lastName: rest.join(" ") || undefined,
    businessName: company,
    email,
    phone,
    industry,
    primaryProblem: message,
    source: "CONTACT_FORM",
    pipelineStage: "NEW",
    acquisitionSource: campaign
      ? campaign.channel === "GOOGLE_ADS" ? "GOOGLE_ADS"
        : campaign.channel === "GOOGLE_LSA" ? "GOOGLE_LSA"
        : campaign.channel === "META_ADS" ? "META_ADS"
        : campaign.channel === "REFERRAL" ? "REFERRAL"
        : "GOOGLE_ORGANIC"
      : landingPageId ? "WEBSITE" : "DIRECT",
    attribution: campaignId || landingPageId ? { campaignId, landingPageId } : undefined,
    temperature: "WARM",
    qualificationScore: 40,
    qualificationReasons: ["Submitted contact form"],
    leadReceivedAt: now,
    voiceCallIds: [],
    appointmentIds: [],
    timeline_events: [
      { id: newId(), leadId: "", type: "note", label: "Submitted contact form", detail: message, occurredAt: now },
    ],
    createdAt: now,
    updatedAt: now,
  });
  lead.estimatedValue = estimateOpportunityValue(lead);
  void syncLead(lead);

  if (campaignId || landingPageId) {
    demoStore.addAttributionTouchpoint({
      id: newId(),
      organizationId: resolvedOrgId,
      leadId: lead.id,
      type: "form_submit",
      acquisitionSource: lead.acquisitionSource,
      campaignId,
      landingPageId,
      occurredAt: now,
    });
  }

  await dispatchTrigger("lead.created", { organizationId: resolvedOrgId, leadId: lead.id });
  lead.firstAiResponseAt = new Date().toISOString();
  void syncLead(lead);

  return NextResponse.json({
    success: true,
    leadId: lead.id,
    acquisitionSource: lead.acquisitionSource,
    estimatedValue: lead.estimatedValue,
  });
}
