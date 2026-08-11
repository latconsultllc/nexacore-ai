import type { Metadata } from "next";
import { AcquisitionStoryExperience } from "@/features/acquisition-story/acquisition-story-experience";
import { WalkthroughBooker } from "@/features/sales/walkthrough-booker";
import { demoStore } from "@/lib/demo-data/store";
import { ORG_US_ID } from "@/lib/demo-data/seed";

export const metadata: Metadata = {
  title: "See the Acquisition Loop in Action",
  description:
    "Watch a Google Ads lead move through capture, AI qualification, booking, recovery, and a won job — live, in the real NexaCore dashboard.",
};

export default async function DemoPage({ searchParams }: PageProps<"/demo">) {
  const params = await searchParams;
  const leadIdParam = typeof params.leadId === "string" ? params.leadId : undefined;
  const lead = leadIdParam ? demoStore.getLead(leadIdParam) : undefined;

  const org = demoStore.getOrganization(ORG_US_ID)!;
  const campaign = demoStore.campaignsFor(org.id).find((c) => c.channel === "GOOGLE_ADS");
  const staleLead = demoStore
    .leadsFor(org.id)
    .find((l) => l.pipelineStage === "FOLLOW_UP" && demoStore.estimatesForLead(l.id).length > 0);

  const storyOrg = {
    id: org.id,
    name: org.name,
    country: org.country,
    currency: org.currency,
    scenarioId: "ac-stopped",
    campaignId: campaign?.id,
    campaignName: campaign?.name,
    staleLeadId: staleLead?.id,
    staleLeadName: staleLead ? [staleLead.firstName, staleLead.lastName].filter(Boolean).join(" ") : undefined,
    orgSuffix: `?org=${org.id}`,
  };

  return (
    <div className="py-20">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">
            Don&apos;t watch a demo. Watch the pipeline fill up.
          </h1>
          <p className="mt-4 text-muted">
            This isn&apos;t a phone call trick — it&apos;s the whole acquisition loop. A Google Ads
            lead lands, NexaCore responds instantly, qualifies it by voice, books the job, recovers
            a missed call, revives a stale estimate, and closes a job — all as real records you can
            click into.
          </p>
        </div>

        <div className="mt-14">
          <AcquisitionStoryExperience org={storyOrg} />
        </div>

        <div id="walkthrough" className="mx-auto mt-24 max-w-xl scroll-mt-24">
          <h2 className="font-display text-2xl font-medium tracking-tight">
            Prefer to talk it through with our team?
          </h2>
          <p className="mt-2 text-sm text-muted">
            Book a walkthrough and we&apos;ll bring over anything you&apos;ve already told
            NexaCore AI, so you won&apos;t have to repeat yourself.
          </p>
          <div className="mt-6">
            <WalkthroughBooker
              leadId={lead?.id}
              defaultName={[lead?.firstName, lead?.lastName].filter(Boolean).join(" ")}
              defaultEmail={lead?.email}
              defaultCompany={lead?.businessName}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
