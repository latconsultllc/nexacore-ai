import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Pricing",
  description: "NexaCore AI pricing guidance for home-service businesses.",
};

const TIERS = [
  {
    name: "AI Receptionist",
    tagline: "24/7 call answering and booking",
    features: [
      "Inbound call answering, 24/7",
      "Lead qualification & urgency detection",
      "Appointment booking on your calendar",
      "SMS confirmations",
      "Call transcripts & summaries",
    ],
  },
  {
    name: "AI Front Desk",
    tagline: "Phone + website, one system",
    features: [
      "Everything in AI Receptionist",
      "Website AI concierge",
      "Human transfer & callback routing",
      "Unified CRM timeline",
      "Multi-location support",
    ],
    highlighted: true,
  },
  {
    name: "AI Growth System",
    tagline: "Full omnichannel + analytics",
    features: [
      "Everything in AI Front Desk",
      "Lead recovery & follow-up automation",
      "Analytics & ROI dashboards",
      "CRM / field-service integrations",
      "Priority onboarding support",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="py-20">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">Pricing</h1>
          <p className="mt-4 text-muted">
            Pricing is scoped to your call volume, locations, and the channels you want covered.
            These tiers are a starting point — a walkthrough gets you an exact quote.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {TIERS.map((tier) => (
            <Card key={tier.name} className={tier.highlighted ? "border-accent" : undefined}>
              <CardContent className="flex flex-col gap-6 p-6">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{tier.name}</h3>
                  <p className="mt-1 text-sm text-muted">{tier.tagline}</p>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button asChild variant={tier.highlighted ? "primary" : "secondary"}>
                  <Link href="/demo">Get Custom Pricing</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="mt-10 max-w-2xl text-sm text-muted">
          We don&apos;t publish flat per-seat pricing because call volume, number of locations,
          and which channels you turn on change the real cost of running this well. Book a
          walkthrough and we&apos;ll give you a number, not a range.
        </p>
      </div>
    </div>
  );
}
