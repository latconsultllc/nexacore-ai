import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore, newId } from "@/lib/demo-data/store";
import { syncJob } from "@/lib/services/supabase-sync";
import { dispatchTrigger } from "@/lib/services/automation-engine";

// actualRevenue is optional and, when supplied, is taken exactly as entered
// — never derived from estimatedValue. See DataLabel / docs/architecture.md
// on the Actual vs. Estimated distinction this build must never blur.
const BodySchema = z.object({ actualRevenue: z.number().positive().optional() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let json: unknown = {};
  try {
    const text = await request.text();
    if (text) json = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }

  const job = demoStore.getJob(id);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  job.status = "completed";
  job.completedAt = now;
  if (parsed.data.actualRevenue !== undefined) job.actualRevenue = parsed.data.actualRevenue;
  void syncJob(job);

  if (parsed.data.actualRevenue !== undefined) {
    demoStore.addRevenueEvent({
      id: newId(),
      organizationId: job.organizationId,
      leadId: job.leadId,
      jobId: job.id,
      type: "won",
      amount: parsed.data.actualRevenue,
      occurredAt: now,
      note: `${job.serviceName} completed`,
    });
  }

  if (job.leadId) {
    const lead = demoStore.getLead(job.leadId);
    if (lead) {
      lead.pipelineStage = "WON";
      lead.wonAt = now;
      if (parsed.data.actualRevenue !== undefined) lead.actualRevenue = parsed.data.actualRevenue;
      lead.updatedAt = now;
      demoStore.addLeadTimelineEvent(lead.id, {
        type: "job_completed",
        label: `Job completed — ${job.serviceName}`,
        detail: parsed.data.actualRevenue !== undefined ? `$${parsed.data.actualRevenue}` : undefined,
        occurredAt: now,
      });
    }
  }

  await dispatchTrigger("job.completed", { organizationId: job.organizationId, leadId: job.leadId, jobId: job.id });

  return NextResponse.json({ success: true, job });
}
