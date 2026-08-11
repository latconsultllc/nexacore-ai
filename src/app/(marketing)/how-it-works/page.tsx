import type { Metadata } from "next";
import Link from "next/link";
import { PhoneCall, Search, ShieldCheck, CalendarCheck, MessageSquareText, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "How It Works",
  description: "How NexaCore AI answers, qualifies, and books your calls — deterministically.",
};

const STAGES = [
  {
    icon: PhoneCall,
    title: "The call comes in",
    body: "NexaCore answers every call — day, night, weekend, or holiday — with a warm, professional greeting that identifies your business.",
  },
  {
    icon: Search,
    title: "Intent & service are identified",
    body: "Natural-language understanding figures out what the caller needs — an AC repair, a leaking pipe, a maintenance visit — and confirms the details back to them.",
  },
  {
    icon: ShieldCheck,
    title: "Service area & urgency are checked",
    body: "Service area, business hours, and urgency are resolved with deterministic rules, not guesses — NexaCore never promises coverage it can't confirm.",
  },
  {
    icon: CalendarCheck,
    title: "A real appointment gets booked",
    body: "Availability is checked against your actual calendar. NexaCore never invents an open slot, and never claims a booking succeeded until it actually has.",
  },
  {
    icon: MessageSquareText,
    title: "Confirmation goes out",
    body: "An SMS confirmation is sent automatically, and the call is summarized into your CRM with a transcript, urgency, and next action.",
  },
  {
    icon: Users,
    title: "Humans stay in the loop",
    body: "Callers who ask for a person, or calls that match your routing rules, transfer to your team. If a transfer fails, NexaCore takes a message instead of dropping the caller.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="py-20">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">
            How NexaCore actually works.
          </h1>
          <p className="mt-4 text-muted">
            AI handles the conversation. Deterministic code handles the facts — availability,
            service area, business hours, and booking are never left to a guess.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2">
          {STAGES.map((stage, i) => (
            <div key={stage.title} className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <stage.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted">Step {i + 1}</p>
                <h3 className="mt-0.5 text-base font-semibold text-foreground">{stage.title}</h3>
                <p className="mt-1.5 text-sm text-muted">{stage.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16">
          <Button asChild size="lg">
            <Link href="/demo">See It In Action</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
