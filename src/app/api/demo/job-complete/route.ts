import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore, newId } from "@/lib/demo-data/store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { dispatchTrigger } from "@/lib/services/automation-engine";
import { syncJob, syncLead } from "@/lib/services/supabase-sync";
import type { Job } from "@/lib/types/growth";

// Acquisition-story demo step: "a job completes." Creates and completes a
// job for the lead in one shot (the admin flow splits create/complete
// across two routes — this demo condenses that into a single POST) and
// dispatches job.completed so the review-request automation actually
// fires, closing the loop the P0 acceptance test checks for.
const BodySchema = z.object({
  organizationId: z.string(),
  leadId: z.string(),
  serviceName: z.string().min(1).optional(),
  actualRevenue: z.number().positive().optional(),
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
  const rate = checkRateLimit(`demo-job-complete:${forwardedFor}`, 10, 60_000);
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

  const latestEstimate = demoStore
    .estimatesForLead(leadId)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt))[0];
  const serviceName = parsed.data.serviceName ?? latestEstimate?.serviceName ?? "Service Call";
  const estimatedValue = latestEstimate?.estimatedValue ?? lead.estimatedValue ?? 0;
  const actualRevenue = parsed.data.actualRevenue ?? (Math.round(estimatedValue * 1.05) || undefined);

  const now = new Date().toISOString();
  const job: Job = {
    id: newId(),
    organizationId,
    leadId,
    appointmentId: lead.appointmentIds[lead.appointmentIds.length - 1],
    serviceName,
    status: "completed",
    completedAt: now,
    estimatedValue: estimatedValue || undefined,
    actualRevenue,
    createdAt: now,
  };
  demoStore.addJob(job);
  void syncJob(job);

  if (actualRevenue !== undefined) {
    demoStore.addRevenueEvent({
      id: newId(),
      organizationId,
      leadId,
      jobId: job.id,
      type: "won",
      amount: actualRevenue,
      occurredAt: now,
      note: `${serviceName} completed`,
    });
  }

  lead.pipelineStage = "WON";
  lead.wonAt = now;
  if (actualRevenue !== undefined) lead.actualRevenue = actualRevenue;
  lead.updatedAt = now;
  void syncLead(lead);
  demoStore.addLeadTimelineEvent(leadId, {
    type: "job_completed",
    label: `Job completed — ${serviceName}`,
    detail: actualRevenue !== undefined ? `$${actualRevenue}` : undefined,
    occurredAt: now,
  });

  await dispatchTrigger("job.completed", { organizationId, leadId, jobId: job.id });

  const reviewRequested = demoStore
    .reviewRequestsFor(organizationId)
    .some((r) => r.jobId === job.id);

  return NextResponse.json({ success: true, job, reviewRequested });
}
