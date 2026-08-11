import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { demoStore, newId } from "@/lib/demo-data/store";
import { LandingPageTemplate } from "@/components/marketing/landing-page-template";

export async function generateMetadata({ params }: PageProps<"/lp/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = demoStore.getLandingPageBySlug(slug);
  if (!page) return { title: "NexaCore AI" };
  return { title: page.title, description: page.heroSubhead };
}

export default async function LandingPage({ params }: PageProps<"/lp/[slug]">) {
  const { slug } = await params;
  const page = demoStore.getLandingPageBySlug(slug);
  if (!page) notFound();

  // Anonymous page-view touchpoint — server-rendered, so this fires once per
  // request rather than requiring client-side tracking JS.
  demoStore.addAttributionTouchpoint({
    id: newId(),
    organizationId: page.organizationId,
    type: "page_view",
    acquisitionSource: page.campaignId ? (demoStore.getCampaign(page.campaignId)?.channel === "GOOGLE_ADS" ? "GOOGLE_ADS" : "WEBSITE") : "WEBSITE",
    campaignId: page.campaignId,
    landingPageId: page.id,
    occurredAt: new Date().toISOString(),
  });

  return <LandingPageTemplate page={page} organizationId={page.organizationId} />;
}
