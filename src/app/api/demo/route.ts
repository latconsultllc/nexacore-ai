import { NextResponse } from "next/server";
import { z } from "zod";
import { mockVoiceProvider } from "@/lib/providers/voice/mock-voice-provider";
import { demoStore } from "@/lib/demo-data/store";
import { checkRateLimit } from "@/lib/security/rate-limit";

const BodySchema = z.object({
  organizationId: z.string(),
  scenarioId: z.string(),
  leadId: z.string().optional(),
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
  const rate = checkRateLimit(`demo:${forwardedFor}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please slow down." }, { status: 429 });
  }

  if (!demoStore.getOrganization(parsed.data.organizationId)) {
    return NextResponse.json({ error: "Unknown organization" }, { status: 404 });
  }

  const result = await mockVoiceProvider.runDemoScenario(parsed.data);
  return NextResponse.json(result);
}
