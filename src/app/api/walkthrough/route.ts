import { NextResponse } from "next/server";
import { calComSalesSchedulingProvider } from "@/lib/providers/sales-scheduling/calcom-sales-scheduling-provider";
import { isCalComConfigured } from "@/lib/providers/sales-scheduling/config";
import { mockSalesSchedulingProvider } from "@/lib/providers/sales-scheduling/mock-sales-scheduling-provider";
import type { SalesSchedulingProvider } from "@/lib/providers/sales-scheduling/types";
import { BookSalesDemoInputSchema } from "@/lib/schemas/concierge";
import { checkRateLimit } from "@/lib/security/rate-limit";

function getProvider(): SalesSchedulingProvider {
  return isCalComConfigured() ? calComSalesSchedulingProvider : mockSalesSchedulingProvider;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const timezone = searchParams.get("timezone") ?? "America/New_York";
  const slots = await getProvider().checkAvailability(timezone);
  return NextResponse.json({ slots });
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = BookSalesDemoInputSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }

  const forwardedFor = request.headers.get("x-forwarded-for") ?? "anonymous";
  const rate = checkRateLimit(`walkthrough:${forwardedFor}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please slow down." }, { status: 429 });
  }

  const result = await getProvider().bookDemo(parsed.data);
  return NextResponse.json(result);
}
