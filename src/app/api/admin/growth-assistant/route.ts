import { NextResponse } from "next/server";
import { z } from "zod";
import { askGrowthAssistant } from "@/lib/services/growth-assistant-service";
import { checkRateLimit } from "@/lib/security/rate-limit";

const BodySchema = z.object({
  organizationId: z.string(),
  question: z.string().min(1).max(500),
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
  const rate = checkRateLimit(`growth-assistant:${forwardedFor}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please slow down." }, { status: 429 });
  }

  const result = await askGrowthAssistant(parsed.data.organizationId, parsed.data.question);
  return NextResponse.json(result);
}
