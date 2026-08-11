import Link from "next/link";
import { Play, Megaphone, PhoneCall, CalendarCheck, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";

const STEPS = [
  { icon: Megaphone, label: "Lead arrives", detail: "Google Ads lead lands with an opportunity value attached" },
  { icon: PhoneCall, label: "AI qualifies it", detail: "Voice call scores the lead — same record, no duplicate" },
  { icon: CalendarCheck, label: "Job gets booked", detail: "Appointment confirmed, SMS sent automatically" },
  { icon: Trophy, label: "Revenue tracked", detail: "Won job shows up as actual revenue, not a guess" },
];

export function LiveRevenueDemoSection() {
  return (
    <section className="border-b border-border-subtle py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Watch a lead turn into a booked job — live.
          </h2>
          <p className="mt-4 text-muted">
            Not a slideshow. Press play and watch a real lead move through capture, AI
            qualification, and booking, landing as real records in the same dashboard you&apos;d
            use every day.
          </p>
        </div>

        <div className="mt-14 overflow-x-auto">
          <div className="flex min-w-[720px] items-stretch gap-3">
            {STEPS.map((step, i) => (
              <div key={step.label} className="flex flex-1 items-center gap-3">
                <div className="flex-1 rounded-lg border border-border-subtle bg-surface p-5">
                  <step.icon className="h-5 w-5 text-accent" />
                  <p className="mt-3 text-sm font-semibold text-foreground">{step.label}</p>
                  <p className="mt-1 text-xs text-muted">{step.detail}</p>
                </div>
                {i < STEPS.length - 1 && <div className="h-px w-6 shrink-0 bg-border-subtle" />}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 flex justify-center">
          <Button asChild size="lg">
            <Link href="/demo">
              <Play className="h-4 w-4" /> Play the Acquisition Story
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
