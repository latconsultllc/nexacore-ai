import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore, newId } from "@/lib/demo-data/store";
import { syncJob } from "@/lib/services/supabase-sync";
import type { Job } from "@/lib/types/growth";

const BodySchema = z.object({
  organizationId: z.string(),
  leadId: z.string().optional(),
  appointmentId: z.string().optional(),
  serviceName: z.string().min(1),
  estimatedValue: z.number().nonnegative().optional(),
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

  if (!demoStore.getOrganization(parsed.data.organizationId)) {
    return NextResponse.json({ error: "Unknown organization" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const job: Job = {
    id: newId(),
    organizationId: parsed.data.organizationId,
    leadId: parsed.data.leadId,
    appointmentId: parsed.data.appointmentId,
    serviceName: parsed.data.serviceName,
    status: "in_progress",
    estimatedValue: parsed.data.estimatedValue,
    createdAt: now,
  };
  demoStore.addJob(job);
  void syncJob(job);

  return NextResponse.json({ success: true, job });
}
