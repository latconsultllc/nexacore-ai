import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore } from "@/lib/demo-data/store";
import { syncLead } from "@/lib/services/supabase-sync";

const StageSchema = z.enum([
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "APPOINTMENT_BOOKED",
  "ESTIMATE_SCHEDULED",
  "ESTIMATE_SENT",
  "FOLLOW_UP",
  "WON",
  "LOST",
  "REACTIVATION",
]);
const BodySchema = z.object({ stage: StageSchema });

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

  const lead = demoStore.getLead(id);
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  const previousStage = lead.pipelineStage;
  const now = new Date().toISOString();
  lead.pipelineStage = parsed.data.stage;
  if (parsed.data.stage === "WON") lead.wonAt = now;
  if (parsed.data.stage === "LOST") lead.lostAt = now;
  lead.updatedAt = now;

  demoStore.addLeadTimelineEvent(lead.id, {
    type: "stage_changed",
    label: `Stage changed: ${previousStage.replace(/_/g, " ")} → ${parsed.data.stage.replace(/_/g, " ")}`,
    occurredAt: now,
  });

  void syncLead(lead);

  return NextResponse.json({ success: true, lead });
}
