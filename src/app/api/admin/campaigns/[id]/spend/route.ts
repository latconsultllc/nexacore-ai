import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore, newId } from "@/lib/demo-data/store";

const BodySchema = z.object({ amount: z.number().positive(), spendDate: z.string().optional() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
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

  const campaign = demoStore.getCampaign(id);
  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const spend = demoStore.addCampaignSpend({
    id: newId(),
    organizationId: campaign.organizationId,
    campaignId: campaign.id,
    spendDate: parsed.data.spendDate ?? new Date().toISOString().slice(0, 10),
    amount: parsed.data.amount,
    source: "manual",
  });

  return NextResponse.json({ success: true, spend });
}
