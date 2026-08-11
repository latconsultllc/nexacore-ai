"use client";

import Link from "next/link";
import { PhoneCall, CalendarClock, MessageCircleMore } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FinalCta() {
  return (
    <section className="py-28">
      <div className="container-nexa flex flex-col items-center text-center">
        <h2 className="max-w-2xl font-display text-3xl font-medium tracking-tight sm:text-4xl">
          Your next customer could call tonight.
        </h2>
        <p className="mt-4 max-w-lg text-muted">
          Find out what happens when they do.
        </p>
        <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/demo">
              <PhoneCall className="h-4 w-4" /> Experience the AI Receptionist
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/demo">
              <CalendarClock className="h-4 w-4" /> Book a Walkthrough
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="lg"
            onClick={() => document.getElementById("nexa-concierge-trigger")?.click()}
          >
            <MessageCircleMore className="h-4 w-4" /> Ask NexaCore AI
          </Button>
        </div>
      </div>
    </section>
  );
}
