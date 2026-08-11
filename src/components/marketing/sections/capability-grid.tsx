import {
  PhoneCall,
  Sparkles,
  CalendarCheck,
  Users,
  Moon,
  MessageSquareText,
  Globe,
  Database,
  LineChart,
  UserPlus,
} from "lucide-react";

const CAPABILITIES = [
  { icon: PhoneCall, title: "24/7 Call Answering", desc: "Every call gets picked up, day or night." },
  { icon: Sparkles, title: "Instant Lead Qualification", desc: "Service, urgency, and intent captured automatically." },
  { icon: CalendarCheck, title: "Appointment Booking", desc: "Real availability, booked in the conversation." },
  { icon: Users, title: "Human Transfers", desc: "Routed to the right person based on your rules." },
  { icon: Moon, title: "After-Hours Coverage", desc: "Nights, weekends, and holidays fully covered." },
  { icon: MessageSquareText, title: "SMS Confirmation", desc: "Automatic text confirmations customers trust." },
  { icon: Globe, title: "Website AI", desc: "The same intelligence, built into your site." },
  { icon: Database, title: "CRM Sync", desc: "One record per customer, every channel included." },
  { icon: LineChart, title: "Call Intelligence", desc: "Summaries, sentiment, and next actions — automatically." },
  { icon: UserPlus, title: "Lead Recovery", desc: "Follow-up on missed calls and unfinished conversations." },
];

export function CapabilityGrid() {
  return (
    <section className="border-b border-border-subtle bg-surface py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Everything your front office needs, running around the clock.
          </h2>
        </div>
        <div className="mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border-subtle bg-border-subtle sm:grid-cols-2 lg:grid-cols-5">
          {CAPABILITIES.map((c) => (
            <div key={c.title} className="bg-surface p-6">
              <c.icon className="h-5 w-5 text-accent" />
              <h3 className="mt-4 text-sm font-semibold text-foreground">{c.title}</h3>
              <p className="mt-1.5 text-xs text-muted">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
