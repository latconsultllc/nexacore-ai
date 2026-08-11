import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore, newId } from "@/lib/demo-data/store";
import { syncEstimate } from "@/lib/services/supabase-sync";
import { dispatchTrigger } from "@/lib/services/automation-engine";
import type { Estimate } from "@/lib/types/growth";

const BodySchema = z.object({
  organizationId: z.string(),
  leadId: z.string(),
  serviceName: z.string().min(1),
  estimatedValue: z.number().positive(),
  appointmentId: z.string().optional(),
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

  const lead = demoStore.getLead(parsed.data.leadId);
  if (!lead || lead.organizationId !== parsed.data.organizationId) {
    return NextResponse.json({ error: "Lead not found for this organization" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const nextFollowUp = new Date();
  nextFollowUp.setDate(nextFollowUp.getDate() + 1);

  const estimate: Estimate = {
    id: newId(),
    organizationId: parsed.data.organizationId,
    leadId: lead.id,
    appointmentId: parsed.data.appointmentId,
    serviceName: parsed.data.serviceName,
    estimatedValue: parsed.data.estimatedValue,
    sentAt: now,
    status: "sent",
    followUpCadenceDays: [1, 3, 7, 14],
    nextFollowUpAt: nextFollowUp.toISOString(),
    createdAt: now,
  };
  demoStore.addEstimate(estimate);
  void syncEstimate(estimate);

  lead.pipelineStage = "ESTIMATE_SENT";
  lead.estimatedValue = Math.max(lead.estimatedValue ?? 0, parsed.data.estimatedValue);
  lead.updatedAt = now;
  demoStore.addLeadTimelineEvent(lead.id, {
    type: "estimate_sent",
    label: `Estimate sent — ${parsed.data.serviceName}`,
    detail: `$${parsed.data.estimatedValue}`,
    occurredAt: now,
  });

  await dispatchTrigger("estimate.created", { organizationId: parsed.data.organizationId, leadId: lead.id });

  return NextResponse.json({ success: true, estimate });
}
