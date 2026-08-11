import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore } from "@/lib/demo-data/store";
import { syncEstimate } from "@/lib/services/supabase-sync";
import { dispatchTrigger } from "@/lib/services/automation-engine";

// "action" doubles as: disable the follow-up cadence entirely, or manually
// trigger the next follow-up right now (dispatches estimate.unanswered
// directly, bypassing the lazy next_follow_up_at check on read).
const BodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("disable") }),
  z.object({ action: z.literal("trigger_now") }),
]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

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

  const estimate = demoStore.getEstimate(id);
  if (!estimate) {
    return NextResponse.json({ error: "Estimate not found" }, { status: 404 });
  }

  if (parsed.data.action === "disable") {
    estimate.followUpCadenceDays = [];
    estimate.nextFollowUpAt = undefined;
    demoStore.upsertEstimate(estimate);
    void syncEstimate(estimate);
    return NextResponse.json({ success: true, estimate });
  }

  // trigger_now
  const now = new Date().toISOString();
  estimate.lastFollowUpAt = now;
  demoStore.upsertEstimate(estimate);
  void syncEstimate(estimate);
  demoStore.addLeadTimelineEvent(estimate.leadId, {
    type: "estimate_followed_up",
    label: `Estimate follow-up sent — ${estimate.serviceName}`,
    occurredAt: now,
  });
  await dispatchTrigger("estimate.unanswered", { organizationId: estimate.organizationId, leadId: estimate.leadId });

  return NextResponse.json({ success: true, estimate });
}
