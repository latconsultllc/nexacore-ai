import { Phone, MessageSquareText, CalendarClock, Users, Database } from "lucide-react";

const CHANNELS = [
  { icon: Phone, label: "Phone" },
  { icon: MessageSquareText, label: "Website Chat" },
  { icon: CalendarClock, label: "SMS & Scheduling" },
  { icon: Users, label: "Live Team" },
  { icon: Database, label: "CRM" },
];

export function WorkflowSection() {
  return (
    <section className="border-b border-border-subtle bg-surface py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            One AI front desk. Every customer channel.
          </h2>
          <p className="mt-4 text-muted">
            Customers don&apos;t think in channels — they just want an answer. NexaCore keeps
            context as a conversation moves from chat to phone to your team, so nobody repeats
            themselves.
          </p>
        </div>

        <div className="mt-16 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          {CHANNELS.map((c, i) => (
            <div key={c.label} className="flex items-center gap-4 sm:flex-col sm:gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-background">
                <c.icon className="h-5 w-5 text-accent" />
              </div>
              <span className="text-sm font-medium text-foreground sm:text-center">{c.label}</span>
              {i < CHANNELS.length - 1 && (
                <div className="hidden h-px flex-1 bg-border-subtle sm:block" aria-hidden />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
