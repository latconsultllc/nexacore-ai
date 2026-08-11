import Link from "next/link";
import { PhoneCall, Search, MapPin, CalendarCheck, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";

const STEPS = [
  { icon: PhoneCall, label: "Incoming Call", detail: "\"My AC stopped working this morning.\"" },
  { icon: Search, label: "AC Repair Detected", detail: "Intent and requested service identified" },
  { icon: MapPin, label: "Charlotte Verified", detail: "Service area confirmed in real time" },
  { icon: CalendarCheck, label: "Tomorrow 9:00 AM Booked", detail: "Appointment confirmed on the calendar" },
  { icon: MessageSquareText, label: "SMS Sent", detail: "Confirmation texted automatically" },
];

export function LiveDemoSection() {
  return (
    <section className="border-b border-border-subtle py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            See what happens when a customer calls.
          </h2>
          <p className="mt-4 text-muted">
            Every call moves through the same deterministic pipeline — no invented pricing, no
            guessed availability, no promises the system can&apos;t confirm.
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
              <PhoneCall className="h-4 w-4" /> Call the AI
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
