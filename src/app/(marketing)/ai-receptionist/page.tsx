import type { Metadata } from "next";
import Link from "next/link";
import { PhoneCall, CalendarClock, ShieldAlert, Users, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "AI Receptionist",
  description:
    "NexaCore's AI Receptionist answers every call, qualifies leads, books appointments, and escalates emergencies — 24/7.",
};

const FEATURES = [
  { icon: PhoneCall, title: "Every call answered", body: "No more voicemail, no more rings that go unanswered after hours." },
  { icon: CalendarClock, title: "Real appointments booked", body: "Availability checked against your actual calendar, offered as 2–3 real options — never guessed." },
  { icon: ShieldAlert, title: "Emergencies handled safely", body: "Life-safety situations follow your configured protocol instead of being diagnosed by AI." },
  { icon: Users, title: "Transfers when it matters", body: "Callers who ask for a person, or calls matching your routing rules, reach your team." },
  { icon: MessageSquareText, title: "Confirmed by text", body: "Customers get an SMS confirmation the moment a booking is made — never before it's confirmed." },
];

export default function AiReceptionistPage() {
  return (
    <div className="py-20">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">
            The AI Receptionist
          </h1>
          <p className="mt-4 text-muted">
            A warm, professional virtual receptionist that answers every call, understands what a
            customer needs, checks your real schedule, and books the job — all before your phone
            would&apos;ve stopped ringing.
          </p>
          <div className="mt-8 flex gap-3">
            <Button asChild size="lg">
              <Link href="/demo">Call the AI Receptionist</Link>
            </Button>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <f.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted">{f.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
