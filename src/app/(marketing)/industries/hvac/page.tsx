import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "AI Receptionist for HVAC Companies",
  description:
    "NexaCore AI answers HVAC service calls, qualifies AC and furnace emergencies, and books technician appointments — 24/7.",
};

const SCENARIOS = [
  { q: "\"My AC stopped working and it's getting really hot.\"", a: "Identified as AC repair, urgency set to high, next available slot offered." },
  { q: "\"There's a burning smell near my furnace.\"", a: "Flagged as a potential safety issue — caller is told to call 911 if in danger, and the on-call technician is notified immediately." },
  { q: "\"I need my annual maintenance done.\"", a: "Booked as a standard maintenance visit against real technician availability." },
];

export default function HvacIndustryPage() {
  return (
    <div className="py-20">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">
            AI Receptionist for HVAC Companies
          </h1>
          <p className="mt-4 text-muted">
            HVAC calls skew urgent and seasonal — a no-cooling call in July or a no-heat call in
            January can&apos;t wait for a callback. NexaCore answers immediately, qualifies the
            issue, and books the visit.
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <Link href="/demo">Try an HVAC Scenario</Link>
            </Button>
          </div>
        </div>

        <div className="mt-16">
          <h2 className="text-lg font-semibold text-foreground">What NexaCore handles for HVAC teams</h2>
          <div className="mt-6 flex flex-col gap-4">
            {SCENARIOS.map((s) => (
              <div key={s.q} className="rounded-lg border border-border-subtle bg-surface p-5">
                <p className="text-sm font-medium text-foreground">{s.q}</p>
                <p className="mt-1.5 text-sm text-muted">{s.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
