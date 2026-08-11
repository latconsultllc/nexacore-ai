import { Zap, MessageSquareText, PhoneCall } from "lucide-react";

const STATS = [
  { value: "< 60 sec", label: "Average time to first response", icon: Zap },
  { value: "24/7", label: "Every channel — phone, web, SMS — always answered", icon: PhoneCall },
  { value: "0", label: "Leads that sit untouched in an inbox", icon: MessageSquareText },
];

export function SpeedToLeadSection() {
  return (
    <section className="border-b border-border-subtle bg-surface py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            The average business takes hours to respond. NexaCore takes seconds.
          </h2>
          <p className="mt-4 text-muted">
            Speed-to-lead is the single biggest predictor of whether a prospect books with you or
            a competitor. NexaCore responds the moment a lead lands — before they&apos;ve closed
            the tab.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {STATS.map((stat) => (
            <div key={stat.label} className="rounded-lg border border-border-subtle bg-background p-6">
              <stat.icon className="h-5 w-5 text-accent" />
              <div className="mt-4 font-display text-3xl font-medium tracking-tight text-foreground">
                {stat.value}
              </div>
              <p className="mt-2 text-sm text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
