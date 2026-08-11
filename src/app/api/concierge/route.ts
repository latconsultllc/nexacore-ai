import { NextResponse } from "next/server";
import { z } from "zod";
import { postConciergeMessage } from "@/features/web-concierge/concierge-service";
import { checkRateLimit } from "@/lib/security/rate-limit";

const BodySchema = z.object({
  conversationId: z.string().optional(),
  visitorId: z.string().min(1),
  message: z.string().min(1).max(2000),
  landingPage: z.string().optional(),
  campaignId: z.string().optional(),
  landingPageId: z.string().optional(),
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
    return NextResponse.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const rate = checkRateLimit(`concierge:${parsed.data.visitorId}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please slow down." },
      { status: 429 }
    );
  }

  const result = await postConciergeMessage(parsed.data);
  return NextResponse.json(result);
}
