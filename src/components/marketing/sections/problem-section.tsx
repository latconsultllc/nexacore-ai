import { PhoneMissed, Wrench, Clock3, MailQuestion } from "lucide-react";

const PROBLEMS = [
  { icon: PhoneMissed, title: "After-hours calls", desc: "Nights and weekends are when plumbing and HVAC emergencies actually happen — and when nobody's picking up." },
  { icon: Wrench, title: "Busy technicians", desc: "Your team is on a roof or under a sink, not at a desk answering the phone." },
  { icon: Clock3, title: "Slow callbacks", desc: "By the time someone calls a lead back, they've already booked with a competitor." },
  { icon: MailQuestion, title: "Unfollowed web leads", desc: "Website form fills sit in an inbox instead of turning into booked jobs." },
];

export function ProblemSection() {
  return (
    <section className="border-b border-border-subtle py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Every missed call has a price.
          </h2>
          <p className="mt-4 text-muted">
            Home-service businesses lose real revenue every week to calls that ring out, texts
            that go unanswered, and leads that go cold before anyone follows up.
          </p>
        </div>
        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEMS.map((p) => (
            <div key={p.title} className="rounded-lg border border-border-subtle bg-surface p-6">
              <p.icon className="h-5 w-5 text-hot" />
              <h3 className="mt-4 text-sm font-semibold text-foreground">{p.title}</h3>
              <p className="mt-2 text-sm text-muted">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
