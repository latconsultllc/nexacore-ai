import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore } from "@/lib/demo-data/store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { dispatchTrigger } from "@/lib/services/automation-engine";
import { syncEstimate, syncLead } from "@/lib/services/supabase-sync";

// Acquisition-story demo step: "an old estimate is reactivated." Finds the
// lead's most recent unanswered estimate and fires the same
// estimate.unanswered path the real "trigger now" admin action uses (see
// /api/admin/estimates/[id]/route.ts), then moves the lead out of the
// stuck FOLLOW_UP stage so Lost Revenue Intelligence reflects the recovery.
const BodySchema = z.object({
  organizationId: z.string(),
  leadId: z.string(),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }

  const forwardedFor = request.headers.get("x-forwarded-for") ?? "anonymous";
  const rate = checkRateLimit(`demo-estimate-followup:${forwardedFor}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please slow down." }, { status: 429 });
  }

  const { organizationId, leadId } = parsed.data;
  if (!demoStore.getOrganization(organizationId)) {
    return NextResponse.json({ error: "Unknown organization" }, { status: 404 });
  }

  const lead = demoStore.getLead(leadId);
  if (!lead || lead.organizationId !== organizationId) {
    return NextResponse.json({ error: "Lead not found for this organization" }, { status: 404 });
  }

  const estimate = demoStore
    .estimatesForLead(leadId)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt))[0];
  if (!estimate) {
    return NextResponse.json({ error: "No estimate found for this lead" }, { status: 404 });
  }

  const now = new Date().toISOString();
  estimate.lastFollowUpAt = now;
  demoStore.upsertEstimate(estimate);
  void syncEstimate(estimate);

  demoStore.addLeadTimelineEvent(leadId, {
    type: "estimate_followed_up",
    label: `Estimate follow-up sent — ${estimate.serviceName}`,
    occurredAt: now,
  });

  if (lead.pipelineStage === "FOLLOW_UP" || lead.pipelineStage === "NEW" || lead.pipelineStage === "CONTACTED") {
    lead.pipelineStage = "ESTIMATE_SENT";
    lead.updatedAt = now;
    void syncLead(lead);
  }

  await dispatchTrigger("estimate.unanswered", { organizationId, leadId });

  return NextResponse.json({ success: true, estimate, pipelineStage: lead.pipelineStage });
}
