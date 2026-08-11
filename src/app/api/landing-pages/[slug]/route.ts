import { NextResponse } from "next/server";
import { demoStore } from "@/lib/demo-data/store";

// Public, read-only — lets the client-side ConciergeWidget (rendered by the
// shared marketing layout, so it can't read landing-page data via React
// context/props from the /lp/[slug] page it happens to be mounted under)
// look up campaign context by pathname instead.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = demoStore.getLandingPageBySlug(slug);
  if (!page) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: page.id,
    organizationId: page.organizationId,
    campaignId: page.campaignId,
    conciergeOpeningMessage: page.conciergeOpeningMessage,
  });
}
