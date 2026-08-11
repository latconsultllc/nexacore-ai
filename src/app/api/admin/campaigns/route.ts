import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStore, newId } from "@/lib/demo-data/store";

const BodySchema = z.object({
  organizationId: z.string(),
  name: z.string().min(1),
  channel: z.enum(["GOOGLE_ADS", "GOOGLE_LSA", "META_ADS", "ORGANIC", "REFERRAL", "OTHER"]),
  initialSpend: z.number().min(0).optional(),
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
    return NextResponse.json({ error: "Unknown organization" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const campaign = demoStore.addCampaign({
    id: newId(),
    organizationId: parsed.data.organizationId,
    name: parsed.data.name,
    channel: parsed.data.channel,
    status: "active",
    isDemoMode: true,
    createdAt: now,
  });

  if (parsed.data.initialSpend && parsed.data.initialSpend > 0) {
    demoStore.addCampaignSpend({
      id: newId(),
      organizationId: parsed.data.organizationId,
      campaignId: campaign.id,
      spendDate: now.slice(0, 10),
      amount: parsed.data.initialSpend,
      source: "manual",
    });
  }

  return NextResponse.json({ success: true, campaign });
}
