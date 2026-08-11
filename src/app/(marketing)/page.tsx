import type { Metadata } from "next";
import { Hero } from "@/components/marketing/sections/hero";
import { TrustStrip } from "@/components/marketing/sections/trust-strip";
import { ProblemSection } from "@/components/marketing/sections/problem-section";
import { WorkflowSection } from "@/components/marketing/sections/workflow-section";
import { LiveRevenueDemoSection } from "@/components/marketing/sections/live-revenue-demo-section";
import { SpeedToLeadSection } from "@/components/marketing/sections/speed-to-lead-section";
import { AutomatedFollowupSection } from "@/components/marketing/sections/automated-followup-section";
import { CapabilityGrid } from "@/components/marketing/sections/capability-grid";
import { LostLeadRecoverySection } from "@/components/marketing/sections/lost-lead-recovery-section";
import { PipelineCrmSection } from "@/components/marketing/sections/pipeline-crm-section";
import { ReviewsReactivationSection } from "@/components/marketing/sections/reviews-reactivation-section";
import { AttributionRoiSection } from "@/components/marketing/sections/attribution-roi-section";
import { IndustriesSection } from "@/components/marketing/sections/industries-section";
import { RoiCalculator } from "@/components/marketing/sections/roi-calculator";
import { FaqSection } from "@/components/marketing/sections/faq-section";
import { FinalCta } from "@/components/marketing/sections/final-cta";
import { demoStore } from "@/lib/demo-data/store";
import { ORG_US_ID } from "@/lib/demo-data/seed";

export const metadata: Metadata = {
  title: "Turn More Local Leads Into Booked Jobs",
  description:
    "NexaCore is the Client Acquisition OS for home-service businesses — capturing, qualifying, and following up with every lead across phone, web, and SMS, 24/7, then turning them into booked jobs and tracked revenue.",
};

// The 16-section acquisition-story flow (docs/architecture.md): the AI
// Voice Receptionist (CapabilityGrid) stays the flagship feature, but it now
// sits inside the wider capture -> qualify -> book -> follow-up -> recover
// -> reactivate -> attribute loop, instead of leading the page on its own.
export default function HomePage() {
  const demoPhone = demoStore.getOrganization(ORG_US_ID)?.demoUsPhone;

  return (
    <>
      <Hero demoPhone={demoPhone} />
      <TrustStrip />
      <ProblemSection />
      <WorkflowSection />
      <LiveRevenueDemoSection />
      <SpeedToLeadSection />
      <AutomatedFollowupSection />
      <CapabilityGrid />
      <LostLeadRecoverySection />
      <PipelineCrmSection />
      <ReviewsReactivationSection />
      <AttributionRoiSection />
      <IndustriesSection />
      <RoiCalculator />
      <FaqSection />
      <FinalCta />
    </>
  );
}
