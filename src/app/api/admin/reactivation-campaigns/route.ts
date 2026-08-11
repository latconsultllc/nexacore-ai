import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore, newId } from "@/lib/demo-data/store";
import { dispatchTrigger } from "@/lib/services/automation-engine";
import type { ReactivationCampaign } from "@/lib/types/growth";

const BodySchema = z.object({
  organizationId: z.string(),
  name: z.string().min(1),
  offer: z.string().min(1),
  messageTemplate: z.string().min(1),
  channels: z.array(z.enum(["sms", "email", "ai_call"])).min(1),
  audienceLeadIds: z.array(z.string()).default([]),
  // "draft" requires a human to separately flip status to "active"; "launch"
  // activates immediately AND fires lead.inactive for the selected audience
  // now — never auto-launched by the AI draft itself.
  launch: z.boolean().default(false),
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

  const now = new Date().toISOString();
  const campaign: ReactivationCampaign = {
    id: newId(),
    organizationId: parsed.data.organizationId,
    name: parsed.data.name,
    audienceFilter: { leadIds: parsed.data.audienceLeadIds },
    offer: parsed.data.offer,
    messageTemplate: parsed.data.messageTemplate,
    channels: parsed.data.channels,
    status: parsed.data.launch ? "active" : "draft",
    createdBy: "staff",
    createdAt: now,
  };
  demoStore.addReactivationCampaign(campaign);

  if (parsed.data.launch) {
    for (const leadId of parsed.data.audienceLeadIds) {
      await dispatchTrigger("lead.inactive", { organizationId: parsed.data.organizationId, leadId });
    }
  }

  return NextResponse.json({ success: true, campaign });
}
